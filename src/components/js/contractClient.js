import {
  BaseError,
  ContractFunctionRevertedError,
  UserRejectedRequestError,
  WaitForTransactionReceiptTimeoutError,
  decodeErrorResult,
} from 'viem';

/** selector of the standard `Error(string)` revert payload */
const ERROR_STRING_SELECTOR = '0x08c379a0';

/**
 * Gas limit multiplier (percent) applied to the node's gas estimate.
 * `breed` mixes DNA using the block timestamp, so the gas it uses can differ
 * between estimation and mining. Without a margin some transactions ran out of gas.
 */
const GAS_MARGIN_PERCENT = 125n;

/**
 * How long to wait for a sent transaction to be mined. A transaction can hang (e.g. a gas price
 * too low on a testnet); giving up keeps the app usable (#63). The transaction itself is not
 * cancelled: it may still be mined later.
 */
export const TRANSACTION_TIMEOUT_MS = 2 * 60 * 1000;

/** Thrown when a sent transaction is not mined within TRANSACTION_TIMEOUT_MS. */
export class TransactionTimeoutError extends Error {
  constructor() {
    super('The transaction is taking longer than expected. It may still go through: '
      + 'check your wallet.');
    this.name = 'TransactionTimeoutError';
  }
}

/**
 * Converts viem results to the shapes web3.js 1.x returned, which the rest of
 * the app (and the redux store) expects:
 *  - integers (bigint, or number for small uint types) become decimal strings
 *  - functions with several outputs return an object keyed by output name instead of an array
 * @param {*} value a viem return value or event args
 * @param {Array} [outputs] the ABI outputs of the function, used to name tuple results
 */
export function toPlain(value, outputs) {
  if (typeof value === 'bigint' || typeof value === 'number') {
    return value.toString();
  }
  if (Array.isArray(value)) {
    if (outputs && outputs.length > 1 && outputs.length === value.length) {
      return Object.fromEntries(
        outputs.map((output, i) => [output.name, toPlain(value[i])])
      );
    }
    return value.map((item) => toPlain(item));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, toPlain(item)])
    );
  }
  return value;
}

/**
 * Converts arguments to the types viem expects: integer params to bigint.
 * (The app passes ids and wei amounts around as strings.)
 */
function toArgs(inputs, args) {
  return args.map((arg, i) => {
    const type = inputs[i] && inputs[i].type;
    return type && /^u?int\d*$/.test(type) ? BigInt(arg) : arg;
  });
}

/**
 * Finds a revert reason that viem did not decode itself.
 * Some nodes (Ganache did) report reverts with RPC error code -32000, which viem
 * does not treat as a revert (it expects 3 or -32603), so the reason stays buried in
 * the error chain: either as `Error(string)` data or in the node's message,
 * e.g. "VM Exception while processing transaction: revert offer not active".
 * @param {BaseError} err viem error
 * @returns {string|undefined} the revert reason
 */
function findRevertReason(err) {
  let reason;
  err.walk((e) => {
    if (!e) {
      return false;
    }
    const data = e.data && typeof e.data === 'object' ? e.data.data : e.data;
    if (typeof data === 'string' && data.startsWith(ERROR_STRING_SELECTOR)) {
      try {
        [reason] = decodeErrorResult({ abi: [], data, }).args;
        return true;
      } catch {
        // not decodable: keep looking
      }
    }
    const text = [e.details, e.message].find((t) => typeof t === 'string' && /revert /.test(t));
    if (text) {
      const match = /revert (.+)/.exec(text);
      reason = match[1].trim();
      return true;
    }
    return false;
  });
  return reason;
}

/**
 * Turns viem's (long, multi-line) errors into short messages for the UI:
 *  - contract reverts become the revert reason, e.g. "offer not active"
 *  - wallet rejections become "User denied transaction signature"
 *    (matched by the notification saga to show "Cancelled by user")
 */
export function toFriendlyError(err) {
  if (!(err instanceof BaseError)) {
    return err;
  }
  if (err.walk((e) => e instanceof UserRejectedRequestError)) {
    return new Error('User denied transaction signature');
  }
  const revert = err.walk((e) => e instanceof ContractFunctionRevertedError);
  if (revert && revert.reason) {
    return new Error(revert.reason);
  }
  const reason = findRevertReason(err);
  if (reason) {
    return new Error(reason);
  }
  return new Error(err.shortMessage || err.message);
}

/**
 * Thin wrapper around a viem public + wallet client for one contract.
 */
export default class ContractClient {
  address; // contract address

  constructor({ publicClient, walletClient, }, abi) {
    this.publicClient = publicClient;
    this.walletClient = walletClient;
    this.abi = abi;
  }

  getFunctionAbi(functionName) {
    const fn = this.abi.find((item) => item.type === 'function' && item.name === functionName);
    if (!fn) {
      throw new Error(`Function ${functionName} not found in the contract ABI`);
    }
    return fn;
  }

  /**
   * Calls a view function.
   * @param {string} functionName contract function name
   * @param {Array} [args] function arguments
   * @param {string} [account] caller address (msg.sender for the call)
   */
  read = async (functionName, args = [], account = undefined) => {
    const fn = this.getFunctionAbi(functionName);
    try {
      const result = await this.publicClient.readContract({
        address: this.address,
        abi: this.abi,
        functionName,
        args: toArgs(fn.inputs, args),
        account,
      });
      return toPlain(result, fn.outputs);
    } catch (err) {
      throw toFriendlyError(err);
    }
  };

  /**
   * Sends a transaction and waits for it to be mined (like web3.js 1.x `send()`).
   * The gas limit is the estimate plus a safety margin.
   * @param {string} functionName contract function name
   * @param {Array} args function arguments
   * @param {string} account sender address
   * @param {string|bigint} [value] wei to send with the transaction
   * @returns {Promise<object>} the transaction receipt
   */
  write = async (functionName, args, account, value = undefined) => {
    const fn = this.getFunctionAbi(functionName);
    const request = {
      address: this.address,
      abi: this.abi,
      functionName,
      args: toArgs(fn.inputs, args),
      account,
      value: value === undefined ? undefined : BigInt(value),
    };

    try {
      // simulate first: a revert surfaces here with its reason, before the wallet prompt.
      // (viem can't decode MetaMask-wrapped revert data in the estimateGas path)
      await this.publicClient.simulateContract(request);
      const gasEstimate = await this.publicClient.estimateContractGas(request);
      const hash = await this.walletClient.writeContract({
        ...request,
        gas: (gasEstimate * GAS_MARGIN_PERCENT) / 100n,
        // use whichever chain the wallet is on; the app only initializes
        // the contracts on supported chains
        chain: null,
      });
      const receipt = await this.publicClient.waitForTransactionReceipt({
        hash, timeout: TRANSACTION_TIMEOUT_MS,
      });
      if (receipt.status !== 'success') {
        throw new Error(`Transaction ${hash} reverted`);
      }
      return receipt;
    } catch (err) {
      if (err instanceof WaitForTransactionReceiptTimeoutError) {
        throw new TransactionTimeoutError();
      }
      throw toFriendlyError(err);
    }
  };

  /**
   * Watches the contract's events.
   * @param {string[]} eventNames events to pass on
   * @param {function} onEvent called with ({ eventName, args }) for each event,
   *  args converted with toPlain()
   * @returns {function} call to stop watching
   */
  watchEvents = (eventNames, onEvent) => this.publicClient.watchContractEvent({
    address: this.address,
    abi: this.abi,
    onLogs: (logs) => logs
      .filter((log) => eventNames.includes(log.eventName))
      .forEach((log) => onEvent({ eventName: log.eventName, args: toPlain(log.args), })),
    onError: console.error,
  });
}
