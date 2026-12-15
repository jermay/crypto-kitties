/**
 * Runs the Playwright CLI with its browsers kept in the project: <repo>/.playwright
 * (PLAYWRIGHT_BROWSERS_PATH), not the shared user cache.
 *
 * Usage: node scripts/playwright.mjs [args...]
 * npm scripts wrap it: `npm run e2e:install`, `npm run e2e`, `npm run e2e:ui`.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(repoRoot, 'node_modules', '@playwright', 'test', 'cli.js');

const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: repoRoot,
  env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: path.join(repoRoot, '.playwright'), },
});
if (result.error) {
  console.error(result.error.message);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
