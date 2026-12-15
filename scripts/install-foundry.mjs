/* eslint-disable no-console */
/**
 * Installs Foundry (forge, cast, anvil, chisel) into <repo>/.foundry, gitignored.
 * Nothing is installed globally: no PATH or shell profile changes. Run the tools
 * through `npm run forge|cast|anvil -- <args>` (see scripts/foundry.mjs).
 *
 * Usage: npm run foundry:install
 * Needs `sh` and `curl`; on Windows they come with Git for Windows.
 *
 * Steps: download the pinned foundryup installer script, which fetches the foundryup
 * binary and checks it against its GitHub attestation; then `foundryup -i <version>`,
 * which downloads and SHA-checks the Foundry release.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FOUNDRYUP_VERSION = '2.0.0';
const FOUNDRY_VERSION = '1.10.1';

const INIT_URL = `https://raw.githubusercontent.com/foundry-rs/foundryup/v${FOUNDRYUP_VERSION}/foundryup-init.sh`;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const foundryDir = path.join(repoRoot, '.foundry');

function findSh() {
  if (process.platform !== 'win32') return 'sh';
  const gitSh = 'C:\\Program Files\\Git\\bin\\sh.exe';
  const onPath = spawnSync('where', ['sh'], { encoding: 'utf8', });
  if (onPath.status === 0) return onPath.stdout.split(/\r?\n/)[0].trim();
  if (existsSync(gitSh)) return gitSh;
  throw new Error('sh not found: install Git for Windows (Git Bash)');
}

function run(sh, script) {
  const result = spawnSync(sh, ['-c', script], {
    stdio: 'inherit',
    env: { ...process.env, FOUNDRY_DIR: foundryDir.replace(/\\/g, '/'), },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`failed (exit ${result.status}): ${script}`);
}

async function main() {
  const sh = findSh();
  const tmp = mkdtempSync(path.join(tmpdir(), 'foundryup-'));
  try {
    const response = await fetch(INIT_URL);
    if (!response.ok) throw new Error(`download failed: ${response.status} ${INIT_URL}`);
    const initScript = path.join(tmp, 'foundryup-init.sh');
    writeFileSync(initScript, await response.text());

    const q = (p) => `'${p.replace(/\\/g, '/')}'`;
    console.log(`Installing foundryup v${FOUNDRYUP_VERSION} into ${foundryDir}`);
    run(sh, `FOUNDRYUP_VERSION=${FOUNDRYUP_VERSION} sh ${q(initScript)} -y`);
    console.log(`Installing Foundry ${FOUNDRY_VERSION}`);
    run(sh, `${q(path.join(foundryDir, 'bin', 'foundryup'))} -i ${FOUNDRY_VERSION}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true, });
  }
}

main().catch((err) => {
  console.error(err.message);
  // not process.exit(): on Windows it can abort Node while a fetch connection is closing
  process.exitCode = 1;
});
