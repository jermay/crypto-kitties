/**
 * Helpers for the npm scripts that talk to the local Anvil chain (deploy:local, seed:local).
 *
 * Anvil runs with a block every 5 s (`npm run chain:local`) so "ready to breed" follows chain
 * time. Each transaction would wait for the next block, so `withAutomine` mines every
 * transaction straight away while a script runs, then goes back to 5 s blocks, also on failure.
 * A chain that already automines (the e2e test chain) is left as it is.
 *
 * Env: LOCAL_RPC_URL (default http://127.0.0.1:7545); CONTRACT_ADDRESSES_FILE (default
 * public/contract-addresses.json), the file deploy:local writes and seed:local reads.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RPC_URL = process.env.LOCAL_RPC_URL || 'http://127.0.0.1:7545';
export const CHAIN_ID = 1337;
export const BLOCK_TIME = 5;
export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ADDRESSES_FILE = process.env.CONTRACT_ADDRESSES_FILE
  ? path.resolve(process.env.CONTRACT_ADDRESSES_FILE)
  : path.join(repoRoot, 'public', 'contract-addresses.json');

export async function rpc(method, params = []) {
  let response;
  try {
    response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params, }),
    });
  } catch (err) {
    throw new Error(
      `No chain at ${RPC_URL} (${err.cause?.code || err.message}). Start it with: npm run chain:local`,
      { cause: err, }
    );
  }
  const body = await response.json();
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}

/** Checks the chain is the local Anvil and returns its unlocked accounts. */
export async function localAccounts() {
  const chainId = Number(await rpc('eth_chainId'));
  if (chainId !== CHAIN_ID) {
    throw new Error(`${RPC_URL} is chain ${chainId}, expected the local chain ${CHAIN_ID}`);
  }
  try {
    await rpc('anvil_nodeInfo');
  } catch {
    throw new Error(`${RPC_URL} is not Anvil (Ganache still running?). Start Anvil with: npm run chain:local`);
  }
  return rpc('eth_accounts');
}

export async function withAutomine(fn) {
  if (await rpc('anvil_getAutomine')) return fn();

  await rpc('evm_setAutomine', [true]);
  try {
    return await fn();
  } finally {
    await rpc('evm_setIntervalMining', [BLOCK_TIME]);
  }
}

/**
 * Runs `forge script <script> --broadcast` as `sender` (an unlocked Anvil account).
 * `args` are passed on, e.g. ['--sig', 'run(address)', address].
 */
export function forgeScript(script, sender, args = []) {
  const forge = path.join(repoRoot, 'scripts', 'foundry.mjs');
  const result = spawnSync(process.execPath, [
    forge, 'forge', 'script', script,
    '--rpc-url', RPC_URL,
    '--broadcast',
    '--unlocked',
    '--sender', sender,
    ...args,
  ], { stdio: 'inherit', cwd: repoRoot, });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`forge script ${script} failed (exit ${result.status})`);
}
