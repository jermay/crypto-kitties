/* global window -- installProvider and switchAccount run in the browser */
/**
 * Playwright fixtures for the smoke tests:
 *  - every page gets a small injected `window.ethereum` (EIP-1193) that forwards requests to the
 *    test chain. Anvil's accounts are unlocked, so it sends transactions without keys or a wallet
 *    extension. Like MetaMask, it returns no accounts until the app asks to connect.
 *  - the app is served the test contract addresses (contract-addresses.json is intercepted).
 *  - each test starts from the freshly seeded chain: snapshot before, revert after.
 *  - the page has Playwright's fake clock (runs normally; `advanceTime` moves it with the chain).
 *
 * Options: `account` (test.use({ account: ACCOUNTS.owner })) picks the connected account
 * (default: the buyer, who owns kitties #6 and #7).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test as base, expect } from '@playwright/test';
import { createPublicClient, encodeFunctionData, http } from 'viem';

import {
  ACCOUNTS, ADDRESSES_FILE, CHAIN_ID, RPC_URL, repoRoot, rpc,
} from './env.mjs';

/** ABI from the forge build (out/), which the global setup's deploy just compiled. */
function artifactAbi(name) {
  return JSON.parse(readFileSync(path.join(repoRoot, 'out', `${name}.sol`, `${name}.json`), 'utf8')).abi;
}

/**
 * The injected provider. Runs in the browser, so it can only use what is passed in.
 * window.e2eWallet.switchAccount(address) changes the account like a wallet would;
 * window.e2eWallet.rejectNextTransaction() makes the next transaction fail as if rejected.
 */
function installProvider({ rpcUrl, account, }) {
  const listeners = {};
  let current = account;
  let connected = false;
  let rejectNext = false;
  let nextId = 1;

  const emit = (event, value) => (listeners[event] || []).forEach((fn) => fn(value));

  async function send(method, params) {
    const response = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', },
      body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params, }),
    });
    const body = await response.json();
    if (body.error) {
      const err = new Error(body.error.message);
      err.code = body.error.code;
      err.data = body.error.data;
      throw err;
    }
    return body.result;
  }

  window.ethereum = {
    isE2EWallet: true,
    request: async ({ method, params = [], }) => {
      switch (method) {
        case 'eth_requestAccounts':
          connected = true;
          return [current];
        case 'eth_accounts':
          return connected ? [current] : [];
        case 'eth_sendTransaction':
          if (rejectNext) {
            // like the user clicking Reject in the wallet (EIP-1193 code 4001)
            rejectNext = false;
            throw Object.assign(new Error('User rejected the request.'), { code: 4001, });
          }
          return send(method, params);
        default:
          return send(method, params);
      }
    },
    on(event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
      return this;
    },
    removeListener(event, fn) {
      listeners[event] = (listeners[event] || []).filter((f) => f !== fn);
      return this;
    },
    off(event, fn) {
      return this.removeListener(event, fn);
    },
  };

  window.e2eWallet = {
    switchAccount(address) {
      current = address;
      emit('accountsChanged', [address]);
    },
    rejectNextTransaction() {
      rejectNext = true;
    },
  };
}

export const test = base.extend({
  account: [ACCOUNTS.buyer, { option: true, }],

  /** Contract addresses on the test chain ({ kitty, market }). */
  contracts: async ({}, use) => { // eslint-disable-line no-empty-pattern
    const addresses = JSON.parse(readFileSync(ADDRESSES_FILE, 'utf8'));
    await use(addresses[`0x${CHAIN_ID.toString(16)}`]);
  },

  /** Rolls the chain back to the seeded state after each test. */
  snapshot: [async ({}, use) => { // eslint-disable-line no-empty-pattern
    const id = await rpc('evm_snapshot');
    await use(id);
    await rpc('evm_revert', [id]);
  }, { auto: true, }],

  page: async ({ page, account, }, use) => {
    const addresses = JSON.parse(readFileSync(ADDRESSES_FILE, 'utf8'));
    await page.route('**/contract-addresses.json', (route) => route.fulfill({ json: addresses, }));
    await page.addInitScript(installProvider, { rpcUrl: RPC_URL, account, });
    // The UI compares cooldown ends (chain time) with the browser clock. With automine, chain
    // time runs ahead of the wall clock (each block is at least 1 s after the last; seeding
    // leaves it ~15 s ahead). So the page gets a fake clock that starts at chain time, runs
    // normally, and moves forward together with the chain (advanceTime).
    const latest = await rpc('eth_getBlockByNumber', ['latest', false]);
    await page.clock.install({ time: Number(latest.timestamp) * 1000, });

    // the app must not log warnings or errors (deprecations, React warnings, uncaught errors)
    const problems = [];
    page.on('console', (msg) => {
      if (['warning', 'error'].includes(msg.type())) problems.push(`console.${msg.type()}: ${msg.text()}`);
    });
    page.on('pageerror', (err) => problems.push(`uncaught: ${err.message}`));

    await use(page);

    expect(problems, 'browser console warnings / errors').toEqual([]);
  },

  /**
   * The test chain, to check what the UI did:
   * `rpc`, `balance(address)`, `kitty(fn, args)` / `market(fn, args)` (view calls, viem values).
   * To act as another user, outside the app: `sendMarket(from, fn, args)` sends a transaction,
   * `inOneBlock(fn)` mines everything `fn` sends in a single block.
   */
  chain: async ({ contracts, }, use) => {
    const client = createPublicClient({ transport: http(RPC_URL), });
    const kittyAbi = artifactAbi('KittyFactory');
    const marketAbi = artifactAbi('KittyMarketPlace');
    const read = (address, abi) => (functionName, args = []) => client.readContract({
      address, abi, functionName, args,
    });
    await use({
      rpc,
      balance: (address) => client.getBalance({ address, }),
      kitty: read(contracts.kitty, kittyAbi),
      market: read(contracts.market, marketAbi),
      sendMarket: (from, functionName, args = []) => rpc('eth_sendTransaction', [{
        from,
        to: contracts.market,
        data: encodeFunctionData({ abi: marketAbi, functionName, args, }),
      }]),
      async inOneBlock(fn) {
        await rpc('evm_setAutomine', [false]);
        try {
          await fn();
          await rpc('evm_mine');
        } finally {
          await rpc('evm_setAutomine', [true]);
        }
      },
    });
  },

  /** Moves chain time and the page's clock forward, e.g. to end a breeding cooldown. */
  advanceTime: async ({ page, }, use) => {
    await use(async (seconds) => {
      await rpc('evm_increaseTime', [seconds]);
      await rpc('evm_mine');
      await page.clock.fastForward(seconds * 1000);
    });
  },

  /** Drives the app's wallet connection. */
  wallet: async ({ page, }, use) => {
    await use({
      /** Opens the app and connects; resolves when the wallet badge shows the network. */
      async connect() {
        await page.goto('/');
        await page.getByRole('button', { name: 'Connect', exact: true, }).click();
        await expect(page.getByText('Anvil Local')).toBeVisible();
      },
      async switchAccount(address) {
        await page.evaluate((a) => window.e2eWallet.switchAccount(a), address);
      },
      /** The next transaction fails as if the user rejected it in the wallet. */
      async rejectNextTransaction() {
        await page.evaluate(() => window.e2eWallet.rejectNextTransaction());
      },
    });
  },
});

export { expect, ACCOUNTS };
