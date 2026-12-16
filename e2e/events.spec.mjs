import { parseEther } from 'viem';

import { test, expect, ACCOUNTS } from './fixtures.mjs';

// Contract events that arrive together (same block) must all reach the UI (#63).
// Seed: the owner sells #1, #2, #3 and owns #8 (not offered), and has approved the marketplace.

test('shows every offer created in the same block by another user', async ({
  page, wallet, chain,
}) => {
  await wallet.connect();
  await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
  await expect(page.getByTestId('offer-1')).toBeVisible();
  await expect(page.getByTestId('offer-8')).toHaveCount(0);

  // the owner, outside the app: withdraw #1 and #2, then offer #1, #2 and #8 in one block
  await chain.inOneBlock(async () => {
    await chain.sendMarket(ACCOUNTS.owner, 'removeOffer', [1n]);
    await chain.sendMarket(ACCOUNTS.owner, 'removeOffer', [2n]);
  });
  await expect(page.getByTestId('offer-1')).toHaveCount(0);
  await expect(page.getByTestId('offer-2')).toHaveCount(0);

  await chain.inOneBlock(async () => {
    await chain.sendMarket(ACCOUNTS.owner, 'setOffer', [parseEther('0.7'), 1n]);
    await chain.sendMarket(ACCOUNTS.owner, 'setOffer', [parseEther('0.8'), 2n]);
    await chain.sendMarket(ACCOUNTS.owner, 'setOffer', [parseEther('0.9'), 8n]);
  });
  await expect(page.getByTestId('offer-1')).toContainText('Selling For: 0.7 ETH');
  await expect(page.getByTestId('offer-2')).toContainText('Selling For: 0.8 ETH');
  await expect(page.getByTestId('offer-8')).toContainText('Selling For: 0.9 ETH');
});
