import { test, expect } from './fixtures.mjs';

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
