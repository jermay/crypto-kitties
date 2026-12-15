/**
 * Runs a Foundry tool from the project-local install in <repo>/.foundry/bin.
 *
 * Usage: node scripts/foundry.mjs <forge|cast|anvil|chisel> [args...]
 * npm scripts wrap it: `npm run forge -- test`, `npm run cast -- block-number`.
 * Install first with `npm run foundry:install`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = ['forge', 'cast', 'anvil', 'chisel'];

const [tool, ...args] = process.argv.slice(2);
if (!TOOLS.includes(tool)) {
  console.error(`usage: node scripts/foundry.mjs <${TOOLS.join('|')}> [args...]`);
  process.exit(2);
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exe = path.join(repoRoot, '.foundry', 'bin', process.platform === 'win32' ? `${tool}.exe` : tool);
if (!existsSync(exe)) {
  console.error(`${tool} not found at ${exe}. Run: npm run foundry:install`);
  process.exit(1);
}

const result = spawnSync(exe, args, { stdio: 'inherit', cwd: process.cwd(), });
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
