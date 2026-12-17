import { parseEther } from 'viem';

import { test, expect, ACCOUNTS } from './fixtures.mjs';
import { showInBreedList } from './helpers.mjs';

// Seed: the owner offers #4 as a sire for 0.05 ETH; the buyer owns #6 and #7 and has not
// approved the marketplace yet. The seed made #1-#8, so the kitten is #9.
test('buys a sire offer from the Marketplace, approving the marketplace first', async ({
  page, wallet, chain, contracts,
}) => {
  const sellerBefore = await chain.balance(ACCOUNTS.owner);
  await wallet.connect();

  await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
  await page.getByRole('button', { name: 'Sire Offers', }).click();
  const offer = page.getByTestId('offer-4');
  await expect(offer).toContainText('Siring For: 0.05 ETH');
  await offer.getByRole('link', { name: 'Buy', }).click();

  // the breed page opens with #4 as the dad
  await expect(page.getByRole('heading', { name: 'Dad (0.05 ETH)', })).toBeVisible();
  await showInBreedList(page, 6);
  await page.getByRole('button', { name: 'Set as Mum', }).click();

  // buying sire rites needs the marketplace's approval (#98)
  await expect(page.getByText('the Marketplace needs your permission to breed')).toBeVisible();
  await expect(page.getByRole('button', { name: /Give them some privacy/, })).toHaveCount(0);
  await page.getByRole('button', { name: /You are approved/, }).click();
  await expect(page.getByLabel('approved')).toBeVisible(); // wallet badge check mark
  expect(await chain.kitty('isApprovedForAll', [ACCOUNTS.buyer, contracts.market])).toBe(true);

  await page.getByRole('button', { name: 'Give them some privacy (0.05 ETH)', }).click();
  const kittenBox = page.getByRole('heading', { name: 'A new kitten is born!', }).locator('..');
  await expect(kittenBox.getByRole('button', { name: /^#9 Gen 1/, })).toBeVisible();

  // on chain: the buyer owns the kitten of #6 and #4, the seller got paid, the offer is gone
  expect((await chain.kitty('ownerOf', [9n])).toLowerCase()).toBe(ACCOUNTS.buyer);
  const kitten = await chain.kitty('getKitty', [9n]);
  expect([kitten[4], kitten[5]]).toEqual([6, 4]); // mumId, dadId (uint32: numbers)
  expect(await chain.balance(ACCOUNTS.owner)).toBe(sellerBefore + parseEther('0.05'));
  expect(await chain.market('hasActiveOffer', [4n])).toBe(false);

  await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
  await page.getByRole('button', { name: 'Sire Offers', }).click();
  await expect(page.getByRole('button', { name: /^#5 Gen 0/, })).toBeVisible();
  await expect(page.getByRole('button', { name: /^#4 Gen 0/, })).toHaveCount(0);
});

test('offering an own kitty as a sire asks for approval with a siring text', async ({
  page, wallet,
}) => {
  // the buyer has not approved the marketplace yet
  await wallet.connect();
  await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
  const kitty = page.getByTestId('kitty-6');
  await kitty.getByRole('button', { name: 'Sire', exact: true, }).click();

  await expect(kitty.getByText(/offer your kitties as sires/)).toBeVisible();
  await expect(kitty.getByText(/sell your kitties/)).toHaveCount(0);
  await kitty.getByRole('button', { name: /You are approved/, }).click();
  await expect(kitty.getByRole('button', { name: 'Sire Kitty', exact: true, })).toBeVisible();
});
