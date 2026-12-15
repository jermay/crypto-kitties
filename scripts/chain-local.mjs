/* eslint-disable no-console */
/**
 * Starts the local chain: Anvil on 127.0.0.1:7545 with chain ID 1337 (0x539), the network the
 * app and wallet are set up for, mining a block every 5 s so "ready to breed" follows chain time.
 *
 * The chain state is saved to .anvil/state.json (gitignored) every few seconds and on exit, and
 * loaded on the next start, like a Ganache workspace.
 *
 * Usage: npm run chain:local                start, or continue the saved chain
 *        npm run chain:local -- --fresh     delete the saved chain first
 * Accounts: Anvil's default test mnemonic ("test test ... junk"); account 0 deploys the
 * contracts. The private keys are printed when Anvil starts.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

import { BLOCK_TIME, CHAIN_ID, repoRoot } from './local-chain.mjs';

const stateDir = path.join(repoRoot, '.anvil');
const stateFile = path.join(stateDir, 'state.json');

const fresh = process.argv.includes('--fresh');
if (fresh) {
  rmSync(stateDir, { recursive: true, force: true, });
  console.log('Starting a fresh chain (saved state deleted). Run npm run deploy:local next.');
}
mkdirSync(stateDir, { recursive: true, });

const anvil = spawn(process.execPath, [
  path.join(repoRoot, 'scripts', 'foundry.mjs'), 'anvil',
  '--host', '127.0.0.1',
  '--port', '7545',
  '--chain-id', String(CHAIN_ID),
  '--block-time', String(BLOCK_TIME),
  '--state', stateFile,
  '--state-interval', '5',
], { stdio: 'inherit', cwd: repoRoot, });

// Ctrl+C reaches Anvil too: let it save its state and exit, then exit with its code.
process.on('SIGINT', () => {});
anvil.on('exit', (code) => process.exit(code ?? 0));
