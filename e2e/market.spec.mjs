import { parseEther } from 'viem';

import { test, expect, ACCOUNTS } from './fixtures.mjs';

// Seed: the owner sells #1, #2, #3 for 0.1, 0.25, 0.5 ETH; the buyer owns #6 and #7 and has not
// approved the marketplace yet.

test('buys a kitty on the Marketplace', async ({ page, wallet, chain, }) => {
  const sellerBefore = await chain.balance(ACCOUNTS.owner);
  await wallet.connect();

  await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
  const offer = page.getByTestId('offer-1');
  await expect(offer).toContainText('Selling For: 0.1 ETH');
  await offer.getByRole('button', { name: 'Buy', }).click();

  await expect(page.getByText('Successfully purchased kitty #1')).toBeVisible();
  await expect(page.getByTestId('offer-1')).toHaveCount(0);
  await expect(page.getByTestId('offer-2')).toBeVisible();

  // on chain: the buyer owns #1, the seller got paid, the offer is gone
  expect((await chain.kitty('ownerOf', [1n])).toLowerCase()).toBe(ACCOUNTS.buyer);
  expect(await chain.balance(ACCOUNTS.owner)).toBe(sellerBefore + parseEther('0.1'));
  expect(await chain.market('hasActiveOffer', [1n])).toBe(false);

  await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
  await expect(page.getByTestId('kitty-1')).toBeVisible();
  await expect(page.getByTestId(/^kitty-/)).toHaveCount(3);
});

test('sells an own kitty after approving the marketplace, then cancels the offer', async ({
  page, wallet, chain, contracts,
}) => {
  await wallet.connect();

  await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
  const kitty = page.getByTestId('kitty-6');
  await kitty.getByRole('button', { name: 'Sell', exact: true, }).click();

  // selling needs the marketplace's approval first
  await expect(kitty.getByText('give the Marketplace permission to transfer your kitties'))
    .toBeVisible();
  await kitty.getByRole('button', { name: /You are approved/, }).click();
  await expect(page.getByLabel('approved')).toBeVisible(); // wallet badge check mark
  expect(await chain.kitty('isApprovedForAll', [ACCOUNTS.buyer, contracts.market])).toBe(true);

  await kitty.getByRole('spinbutton').fill('0.3');
  await kitty.getByRole('button', { name: 'Sell Kitty', exact: true, }).click();
  await expect(kitty).toContainText('Selling For: 0.3 ETH');
  const [seller, price, , , isSireOffer, active] = await chain.market('getOffer', [6n]);
  expect([seller.toLowerCase(), price, isSireOffer, active])
    .toEqual([ACCOUNTS.buyer, parseEther('0.3'), false, true]);

  // the seller sees the offer on the Marketplace with Cancel instead of Buy
  await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
  const offer = page.getByTestId('offer-6');
  await expect(offer).toContainText('Selling For: 0.3 ETH');
  await expect(offer.getByRole('button', { name: 'Buy', })).toHaveCount(0);
  await offer.getByRole('button', { name: 'Cancel', }).click();

  await expect(page.getByText('Offer for kitty #6 cancelled!')).toBeVisible();
  await expect(page.getByTestId('offer-6')).toHaveCount(0);
  expect(await chain.market('hasActiveOffer', [6n])).toBe(false);
  expect((await chain.kitty('ownerOf', [6n])).toLowerCase()).toBe(ACCOUNTS.buyer);
});

// #119: the owner has approved the marketplace (seed) and owns #8, which is not offered
test.describe('offer price (#119)', () => {
  test.use({ account: ACCOUNTS.owner, });

  for (const { action, plural, } of [
    { action: 'Sell', plural: 'Selling', },
    { action: 'Sire', plural: 'Siring', },
  ]) {
    test(`${action}: needs a valid price and asks before offering for 0 ETH`, async ({
      page, wallet, chain,
    }) => {
      await wallet.connect();
      await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
      const kitty = page.getByTestId('kitty-8');
      await kitty.getByRole('button', { name: action, exact: true, }).click();

      const price = kitty.getByPlaceholder('Price');
      const submit = kitty.getByRole('button', { name: `${action} Kitty`, exact: true, });
      await expect(price).toBeVisible();
      await expect(submit).toBeDisabled();
      await price.fill('-1');
      await expect(submit).toBeDisabled();

      // 0 ETH: asks first; Cancel goes back to the price
      await price.fill('0');
      await submit.click();
      await expect(kitty.getByText('for 0 ETH?')).toBeVisible();
      await kitty.getByRole('button', { name: 'Cancel', exact: true, }).click();
      await expect(price).toHaveValue('0');
      expect(await chain.market('hasActiveOffer', [8n])).toBe(false);

      await submit.click();
      await kitty.getByRole('button', { name: `Yes, ${action.toLowerCase()} for 0 ETH`, }).click();
      await expect(kitty).toContainText(`${plural} For: 0 ETH`);
      const [, offerPrice, , , isSireOffer, active] = await chain.market('getOffer', [8n]);
      expect([offerPrice, isSireOffer, active]).toEqual([0n, action === 'Sire', true]);
    });
  }
});

test('says so when there are no offers', async ({ page, wallet, chain, }) => {
  await wallet.connect();
  await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
  await expect(page.getByTestId('offer-1')).toBeVisible();
  await expect(page.getByText('No kitties for sale')).toHaveCount(0);

  // the owner, outside the app, withdraws every offer
  await chain.inOneBlock(async () => {
    for (const id of [1n, 2n, 3n, 4n, 5n]) {
      await chain.sendMarket(ACCOUNTS.owner, 'removeOffer', [id]); // eslint-disable-line no-await-in-loop
    }
  });
  await expect(page.getByText('No kitties for sale')).toBeVisible();
  await page.getByRole('button', { name: 'Sire Offers', }).click();
  await expect(page.getByText('No sire offers')).toBeVisible();
});
