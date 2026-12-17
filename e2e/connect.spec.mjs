import { test, expect, ACCOUNTS } from './fixtures.mjs';
import { RPC_URL } from './env.mjs';

test('connects to the test chain and shows the seeded kitties', async ({ page, wallet, }) => {
  await wallet.connect();

  await expect(page.getByText(/^8 of 65535 /)).toBeVisible();

  await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
  await expect(page.getByRole('heading', { name: 'My Kitties', })).toBeVisible();
  // the buyer owns #6 and #7 (scripts/Seed.s.sol)
  const kitties = page.getByRole('button', { name: /^#\d+ Gen/, });
  await expect(kitties).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^#6 Gen 0/, })).toBeVisible();
  await expect(page.getByRole('button', { name: /^#7 Gen 0/, })).toBeVisible();
});

test('My Kitties says it is loading, not that there are no kitties, until they arrive', async ({
  page, wallet,
}) => {
  // slow down the contract reads (the kitties load right after connecting)
  await page.route(RPC_URL, async (route) => {
    if (route.request().postDataJSON()?.method === 'eth_call') {
      await new Promise((resolve) => { setTimeout(resolve, 1500); });
    }
    await route.continue();
  });
  await wallet.connect();
  await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();

  await expect(page.getByText('Loading kitties')).toBeVisible();
  await expect(page.getByText(/You have no kitt/)).toHaveCount(0);
  await expect(page.getByTestId('kitty-6')).toBeVisible({ timeout: 15_000, });
  await expect(page.getByText('Loading kitties')).toHaveCount(0);
});

test.describe('with no kitties', () => {
  test.use({ account: ACCOUNTS.other, });

  test('My Kitties points to the Marketplace', async ({ page, wallet, }) => {
    await wallet.connect();
    await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
    await expect(page.getByText('You have no kitties! Go to the Marketplace to adopt some!'))
      .toBeVisible();
  });
});
