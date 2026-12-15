/* eslint-disable no-console */
/**
 * Starts the test chain before the run: a fresh Anvil (no saved state, automine) on RPC_PORT,
 * then deploys and seeds it with the same scripts as the dev chain (deploy:local, seed:local),
 * writing the contract addresses to e2e/.out/ instead of public/.
 * Returns the teardown, which stops Anvil.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

import {
  ADDRESSES_FILE, ANVIL_LOG, CHAIN_ID, OUT_DIR, RPC_PORT, RPC_URL, repoRoot, rpc,
} from './env.mjs';

const anvilExe = path.join(repoRoot, '.foundry', 'bin', process.platform === 'win32' ? 'anvil.exe' : 'anvil');

async function chainIsUp() {
  try {
    await rpc('eth_chainId');
    return true;
  } catch {
    return false;
  }
}

async function waitForChain(anvil, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (anvil.exitCode !== null) {
      throw new Error(`Anvil exited with code ${anvil.exitCode}. See ${ANVIL_LOG}`);
    }
    // eslint-disable-next-line no-await-in-loop
    if (await chainIsUp()) return;
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => { setTimeout(resolve, 200); });
  }
  throw new Error(`Anvil did not start on ${RPC_URL} within ${timeoutMs} ms. See ${ANVIL_LOG}`);
}

/** Runs one of the chain npm scripts (deploy-local, seed-local) against the test chain. */
function runScript(name) {
  const result = spawnSync(process.execPath, [path.join(repoRoot, 'scripts', `${name}.mjs`)], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, LOCAL_RPC_URL: RPC_URL, CONTRACT_ADDRESSES_FILE: ADDRESSES_FILE, },
  });
  if (result.status !== 0) {
    throw new Error(`${name} failed (exit ${result.status}):\n${result.stdout}\n${result.stderr}`);
  }
}

export default async function globalSetup() {
  if (!existsSync(anvilExe)) {
    throw new Error(`Anvil not found at ${anvilExe}. Run: npm run foundry:install`);
  }
  // never deploy to a chain the tests didn't start (e.g. a dev chain on this port)
  if (await chainIsUp()) {
    throw new Error(`Port ${RPC_PORT} is already in use. Stop that chain or set E2E_RPC_PORT.`);
  }

  rmSync(OUT_DIR, { recursive: true, force: true, });
  mkdirSync(OUT_DIR, { recursive: true, });

  const log = createWriteStream(ANVIL_LOG);
  const anvil = spawn(anvilExe, [
    '--host', '127.0.0.1',
    '--port', String(RPC_PORT),
    '--chain-id', String(CHAIN_ID),
  ], { cwd: repoRoot, });
  anvil.stdout.pipe(log);
  anvil.stderr.pipe(log);

  const teardown = async () => {
    if (anvil.exitCode === null) {
      const exited = new Promise((resolve) => { anvil.once('exit', resolve); });
      anvil.kill();
      await exited;
    }
  };

  try {
    await waitForChain(anvil);
    console.log(`Test chain on ${RPC_URL}: deploying and seeding...`);
    runScript('deploy-local');
    runScript('seed-local');
  } catch (err) {
    await teardown();
    throw err;
  }

  return teardown;
}
