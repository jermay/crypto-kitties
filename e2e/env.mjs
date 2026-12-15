/**
 * Settings shared by the Playwright config, the global setup and the test fixtures.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The test chain: its own Anvil, so the dev chain (7545) is never touched. */
export const RPC_PORT = Number(process.env.E2E_RPC_PORT || 8546);
export const RPC_URL = `http://127.0.0.1:${RPC_PORT}`;
export const CHAIN_ID = 1337;

/** The dev server the tests open (Vite, started by Playwright, never reused). */
export const APP_PORT = Number(process.env.E2E_APP_PORT || 3100);
export const APP_URL = `http://127.0.0.1:${APP_PORT}`;

/** Test run output (gitignored): addresses of the test contracts, Anvil log. */
export const OUT_DIR = path.join(repoRoot, 'e2e', '.out');
export const ADDRESSES_FILE = path.join(OUT_DIR, 'contract-addresses.json');
export const ANVIL_LOG = path.join(OUT_DIR, 'anvil.log');

/**
 * Anvil's default accounts (test mnemonic "test test ... junk"), all unlocked.
 * The seed script (scripts/Seed.s.sol) gives the owner kitties #1-#5 (#1-#3 for sale,
 * #4 and #5 as sires) and #8, and the buyer #6 and #7.
 */
export const ACCOUNTS = {
  owner: '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266',
  buyer: '0x70997970c51812dc3a010c7d01b50e0d17dc79c8',
  other: '0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc',
};

/** Sends a JSON-RPC request to the test chain. */
export async function rpc(method, params = []) {
  const response = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params, }),
  });
  const body = await response.json();
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}
