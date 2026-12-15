/**
 * Seeds the local Anvil chain with test kitties and offers (scripts/Seed.s.sol), as the first
 * account (the contract owner), giving two kitties to the second account.
 *
 * Usage: npm run seed:local (after npm run deploy:local)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  CHAIN_ID, forgeScript, localAccounts, repoRoot, rpc, withAutomine,
} from './local-chain.mjs';

const ADDRESSES_FILE = path.join(repoRoot, 'public', 'contract-addresses.json');

function deployedAddresses() {
  const chainId = `0x${CHAIN_ID.toString(16)}`;
  let addresses;
  try {
    addresses = JSON.parse(readFileSync(ADDRESSES_FILE, 'utf8'))[chainId];
  } catch {
    addresses = null;
  }
  if (!addresses?.kitty || !addresses?.market) {
    throw new Error(`No contract addresses for chainId ${chainId} in ${ADDRESSES_FILE}. Run: npm run deploy:local`);
  }
  return addresses;
}

async function main() {
  const [owner, buyer] = await localAccounts();
  const { kitty, market, } = deployedAddresses();
  // after `chain:local -- --fresh` the file still holds the old addresses
  if (await rpc('eth_getCode', [kitty, 'latest']) === '0x') {
    throw new Error(`No contract at ${kitty} on this chain. Run: npm run deploy:local`);
  }

  await withAutomine(() => forgeScript(
    'scripts/Seed.s.sol:Seed',
    owner,
    ['--sig', 'run(address,address,address,address)', kitty, market, owner, buyer]
  ));
}

main().catch((err) => {
  console.error(err.message);
  // not process.exit(): on Windows it can abort Node while a fetch connection is closing
  process.exitCode = 1;
});
