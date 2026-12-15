/* eslint-disable no-console */
/**
 * Deploys the contracts to the local Anvil chain as its first account (the contract owner)
 * and writes their addresses to public/contract-addresses.json, keyed by hex chainId, for the
 * front end to load. Other chainIds already in the file are kept.
 *
 * Usage: npm run deploy:local (with `npm run chain:local` running)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  CHAIN_ID, forgeScript, localAccounts, repoRoot, withAutomine,
} from './local-chain.mjs';

const OUTPUT_FILE = path.join(repoRoot, 'public', 'contract-addresses.json');
const BROADCAST_FILE = path.join(repoRoot, 'broadcast', 'Deploy.s.sol', String(CHAIN_ID), 'run-latest.json');

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

/** The addresses Deploy.run() returned, from the broadcast file forge wrote. */
function deployedAddresses() {
  const broadcast = readJson(BROADCAST_FILE, null);
  const kitty = broadcast?.returns?.kitty?.value;
  const market = broadcast?.returns?.market?.value;
  if (!kitty || !market) throw new Error(`No kitty/market addresses in ${BROADCAST_FILE}`);
  return { kitty, market, };
}

async function main() {
  const [owner] = await localAccounts();
  console.log(`Deploying as ${owner}`);

  await withAutomine(() => forgeScript('scripts/Deploy.s.sol:Deploy', owner));

  const { kitty, market, } = deployedAddresses();
  const chainId = `0x${CHAIN_ID.toString(16)}`;
  const addresses = readJson(OUTPUT_FILE, {});
  addresses[chainId] = { kitty, market, };
  writeFileSync(OUTPUT_FILE, `${JSON.stringify(addresses, null, 2)}\n`);

  console.log(`Wrote contract addresses for chainId ${chainId} to ${OUTPUT_FILE}`);
  console.log(`  kitty (KittyFactory):      ${kitty}`);
  console.log(`  market (KittyMarketPlace): ${market}`);
}

main().catch((err) => {
  console.error(err.message);
  // not process.exit(): on Windows it can abort Node while a fetch connection is closing
  process.exitCode = 1;
});
