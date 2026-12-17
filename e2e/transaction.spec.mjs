/* global window, document -- the scroll checks run in the browser */
import { test, expect } from './fixtures.mjs';

// One transaction at a time (#63). With automine off a sent transaction stays pending until the
// test mines it. Seed: the owner sells #1 and #2; the buyer owns #6 and has not approved the
// marketplace yet.

/** TRANSACTION_TIMEOUT_MS in src/components/js/contractClient.js */
const TRANSACTION_TIMEOUT_MS = 2 * 60 * 1000;

const pendingTransactions = async (chain) => Number((await chain.rpc('txpool_status')).pending);

/** Runs fn with automine off (transactions stay pending until `evm_mine`). */
async function withoutAutomine(chain, fn) {
  await chain.rpc('evm_setAutomine', [false]);
  try {
    await fn();
  } finally {
    await chain.rpc('evm_setAutomine', [true]);
  }
}

test.beforeEach(async ({ page, wallet, }) => {
  await wallet.connect();
  await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
});

test('disables transaction buttons while a transaction is pending', async ({ page, chain, }) => {
  const buy1 = page.getByTestId('offer-1').getByRole('button', { name: 'Buy', });
  const buy2 = page.getByTestId('offer-2').getByRole('button', { name: 'Buy', });

  await withoutAutomine(chain, async () => {
    await buy1.click();
    await expect(page.getByText('Buying kitty...')).toBeVisible();
    await expect(buy2).toBeDisabled();

    // also on other pages: the market approval asked for before selling
    await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
    const kitty = page.getByTestId('kitty-6');
    await kitty.getByRole('button', { name: 'Sell', exact: true, }).click();
    await expect(kitty.getByRole('button', { name: /You are approved/, })).toBeDisabled();
    await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();

    expect(await pendingTransactions(chain)).toBe(1);
    await chain.rpc('evm_mine');
  });

  await expect(page.getByTestId('offer-1')).toHaveCount(0);
  await expect(buy2).toBeEnabled();
  await buy2.click();
  await expect(page.getByText('Successfully purchased kitty #2')).toBeVisible();
});

test('stops waiting for a transaction that is not mined in time', async ({ page, chain, }) => {
  const buy1 = page.getByTestId('offer-1').getByRole('button', { name: 'Buy', });
  const buy2 = page.getByTestId('offer-2').getByRole('button', { name: 'Buy', });

  await withoutAutomine(chain, async () => {
    await buy1.click();
    // the timeout starts once the transaction is sent (the buttons lock at the click)
    await expect.poll(() => pendingTransactions(chain)).toBe(1);
    await page.waitForTimeout(500);
    await page.clock.fastForward(TRANSACTION_TIMEOUT_MS);

    await expect(page.getByText('The transaction is taking longer than expected')).toBeVisible();
    await expect(buy2).toBeEnabled();
    await expect(page.getByTestId('offer-1')).toBeVisible(); // not bought (yet)

    // it can still be mined later: the contract event updates the page
    await chain.rpc('evm_mine');
  });
  await expect(page.getByTestId('offer-1')).toHaveCount(0);
});

test('a rejected transaction unlocks; the next one replaces its message', async ({
  page, wallet,
}) => {
  const status = page.getByRole('alert').filter({ hasText: 'Transaction Status', });
  const buy1 = page.getByTestId('offer-1').getByRole('button', { name: 'Buy', });
  const buy2 = page.getByTestId('offer-2').getByRole('button', { name: 'Buy', });

  await wallet.rejectNextTransaction();
  await buy1.click();
  await expect(status).toContainText('Cancelled by user');
  await expect(buy2).toBeEnabled();

  // the failure message stays until closed, but a new transaction replaces it
  await buy2.click();
  await expect(page.getByText('Successfully purchased kitty #2')).toBeVisible();
  await expect(page.getByText('Cancelled by user')).toHaveCount(0);
  await expect(page.getByTestId('offer-1')).toBeVisible();
});

test('the transaction message shows on screen when the page is scrolled down', async ({
  page, wallet,
}) => {
  const status = page.getByRole('alert').filter({ hasText: 'Transaction Status', });
  // a short window, so the offer at the end of the list needs scrolling
  await page.setViewportSize({ width: 1280, height: 400, });
  const buy3 = page.getByTestId('offer-3').getByRole('button', { name: 'Buy', });
  await buy3.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);

  await wallet.rejectNextTransaction();
  await buy3.click();
  await expect(status).toContainText('Cancelled by user');
  // still scrolled down (the failure message stays until closed): all of it on screen
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await expect(status).toBeInViewport({ ratio: 1, });
});
