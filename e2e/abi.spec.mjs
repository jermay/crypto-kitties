import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

import { repoRoot } from './env.mjs';

// The front end's ABIs must be the ones of the contracts it talks to. The global setup has just
// built the contracts (out/). After changing a contract: `npm run abi:export`.

/**
 * `export const abi = [...]` from a front-end ABI file. Read as text and evaluated (the repo is not
 * "type": "module", so Node can't import it); it is our own file, and only a literal.
 */
function frontEndAbi(file) {
  const source = readFileSync(path.join(repoRoot, 'src', 'components', 'js', file), 'utf8');
  return new Function(source.replace(/^export const abi\s*=/m, 'return'))();
}

function buildAbi(contract) {
  return JSON.parse(readFileSync(path.join(repoRoot, 'out', `${contract}.sol`, `${contract}.json`), 'utf8')).abi;
}

for (const [file, contract] of [['abi.js', 'KittyFactory'], ['kittyMarketplace.abi.js', 'KittyMarketPlace']]) {
  test(`${file} is the ABI of ${contract} in the build`, () => {
    expect(frontEndAbi(file)).toEqual(buildAbi(contract));
  });
}
