/* eslint-disable no-console */
/**
 * Starts the local chain: Anvil on 127.0.0.1:7545 with chain ID 1337 (0x539), the network the
 * app and wallet are set up for, mining a block every 5 s so "ready to breed" follows chain time.
 *
 * The chain state is kept in .anvil/state.json (gitignored) and loaded on the next start, like a
 * Ganache workspace. This script saves it, not Anvil: every few seconds and on Ctrl+C it asks
 * Anvil for its state (anvil_dumpState) and writes it to a temporary file that then replaces
 * state.json, so an interrupted save can never leave a cut-off state file. Anvil runs in its own
 * process group, so Ctrl+C reaches only this script, which saves and then stops Anvil.
 *
 * Usage: npm run chain:local                start, or continue the saved chain
 *        npm run chain:local -- --fresh     delete the saved chain first
 * Stop:  Ctrl+C (once: save and stop; a second Ctrl+C stops without saving).
 * Accounts: Anvil's default test mnemonic ("test test ... junk"); account 0 deploys the
 * contracts. The private keys are printed when Anvil starts.
 */
import { spawn } from 'node:child_process';
import {
  existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { gunzipSync } from 'node:zlib';

import { BLOCK_TIME, CHAIN_ID, repoRoot } from './local-chain.mjs';

const HOST = '127.0.0.1';
const PORT = 7545;
const RPC = `http://${HOST}:${PORT}`;
const SAVE_INTERVAL_MS = 5000;

const stateDir = path.join(repoRoot, '.anvil');
const stateFile = path.join(stateDir, 'state.json');
const tempFile = `${stateFile}.tmp`;
const anvilExe = path.join(
  repoRoot, '.foundry', 'bin', process.platform === 'win32' ? 'anvil.exe' : 'anvil'
);

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function portInUse() {
  return new Promise((resolve) => {
    const socket = net.connect(PORT, HOST);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false));
  });
}

async function rpc(method, params = []) {
  const response = await fetch(RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json', },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params, }),
  });
  const body = await response.json();
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}

let lastSaved = null;

/** Saves the chain state: anvil_dumpState (gzipped JSON) → temp file → state.json. */
async function saveState() {
  const dump = await rpc('anvil_dumpState');
  const json = gunzipSync(Buffer.from(dump.slice(2), 'hex')).toString('utf8');
  if (json === lastSaved) return;
  JSON.parse(json); // never replace a good file with something that won't load
  writeFileSync(tempFile, json);
  renameSync(tempFile, stateFile);
  lastSaved = json;
}

async function main() {
  if (!existsSync(anvilExe)) {
    fail(`anvil not found at ${anvilExe}. Run: npm run foundry:install`);
    return;
  }
  if (await portInUse()) {
    fail(`Port ${PORT} is already in use: is the local chain already running? `
      + 'Stop it (or the leftover anvil process) first.');
    return;
  }

  if (process.argv.includes('--fresh')) {
    rmSync(stateDir, { recursive: true, force: true, });
    console.log('Starting a fresh chain (saved state deleted). Run npm run deploy:local next.');
  }
  mkdirSync(stateDir, { recursive: true, });
  rmSync(tempFile, { force: true, });

  const args = [
    '--host', HOST,
    '--port', String(PORT),
    '--chain-id', String(CHAIN_ID),
    '--block-time', String(BLOCK_TIME),
  ];
  if (existsSync(stateFile)) {
    try {
      lastSaved = readFileSync(stateFile, 'utf8');
      JSON.parse(lastSaved);
    } catch (err) {
      fail(`The saved chain in ${stateFile} can't be read (${err.message}).\n`
        + 'Start a fresh chain with: npm run chain:local -- --fresh');
      return;
    }
    args.push('--load-state', stateFile);
  }

  // detached: its own process group, so Ctrl+C in the terminal reaches only this script
  const anvil = spawn(anvilExe, args, {
    cwd: repoRoot, detached: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  // Anvil logs every RPC call by name: leave out this script's own saves
  createInterface({ input: anvil.stdout, crlfDelay: Infinity, }).on('line', (line) => {
    if (line.trim() !== 'anvil_dumpState') console.log(line);
  });
  anvil.stderr.pipe(process.stderr);

  let stopping = false;
  let saving = Promise.resolve();
  const saveSafely = () => {
    saving = saving.then(saveState).catch((err) => {
      if (!stopping) console.error(`Saving the chain state failed: ${err.message}`);
    });
    return saving;
  };

  const timer = setInterval(saveSafely, SAVE_INTERVAL_MS);

  anvil.on('exit', (code) => {
    clearInterval(timer);
    if (!stopping) {
      fail(`Anvil stopped unexpectedly (exit code ${code}).`);
    }
  });

  // if this script exits for any other reason, don't leave Anvil running
  process.on('exit', () => {
    if (anvil.exitCode === null) anvil.kill();
  });

  async function stop(signal) {
    if (stopping) {
      console.log('\nStopping without saving.');
      anvil.kill();
      return;
    }
    stopping = true;
    clearInterval(timer);
    console.log(`\n${signal}: saving the chain state...`);
    try {
      await saving;
      await saveState();
      console.log(`Saved to ${path.relative(repoRoot, stateFile)}. Stopping Anvil.`);
    } catch (err) {
      fail(`Saving the chain state failed: ${err.message}. The last save is kept.`);
    }
    anvil.kill();
  }

  // SIGINT: Ctrl+C. SIGBREAK: Ctrl+Break (Windows). SIGHUP: terminal closed. SIGTERM: kill.
  ['SIGINT', 'SIGBREAK', 'SIGHUP', 'SIGTERM'].forEach((signal) => {
    process.on(signal, () => stop(signal));
  });
}

main();
