import { test, expect, ACCOUNTS } from './fixtures.mjs';

// The owner deployed the contracts: it is the contract owner and a kitty creator.
test.use({ account: ACCOUNTS.owner, });

const creator = (page, address) => page.getByTestId(`creator-${address}`);

test.beforeEach(async ({ page, wallet, }) => {
  await wallet.connect();
  await page.getByRole('link', { name: 'Admin', exact: true, }).click();
  await expect(creator(page, ACCOUNTS.owner)).toBeVisible();
});

test('adds a kitty creator: only a valid address, and the box is cleared after', async ({
  page, chain,
}) => {
  const address = page.getByPlaceholder('Kitty Creator address');
  const add = page.getByRole('button', { name: 'Add', exact: true, });
  await expect(add).toBeDisabled();
  await address.fill('not an address');
  await expect(add).toBeDisabled();
  await address.fill(ACCOUNTS.other.slice(0, -1));
  await expect(add).toBeDisabled();

  await address.fill(ACCOUNTS.other);
  await add.click();

  await expect(creator(page, ACCOUNTS.other)).toHaveCount(1);
  await expect(address).toHaveValue('');
  await expect(add).toBeDisabled();
  expect(await chain.kitty('isKittyCreator', [ACCOUNTS.other])).toBe(true);
});

test('removes a kitty creator only after confirming', async ({ page, chain, }) => {
  await page.getByPlaceholder('Kitty Creator address').fill(ACCOUNTS.other);
  await page.getByRole('button', { name: 'Add', exact: true, }).click();
  const row = creator(page, ACCOUNTS.other);
  await expect(row).toBeVisible();

  // Cancel keeps it
  await row.getByRole('button', { name: 'Remove', exact: true, }).click();
  await expect(row.getByText(`Remove ${ACCOUNTS.other}?`)).toBeVisible();
  await row.getByRole('button', { name: 'Cancel', exact: true, }).click();
  await expect(row.getByRole('button', { name: 'Remove', exact: true, })).toBeVisible();
  expect(await chain.kitty('isKittyCreator', [ACCOUNTS.other])).toBe(true);

  await row.getByRole('button', { name: 'Remove', exact: true, }).click();
  await row.getByRole('button', { name: 'Yes, remove', exact: true, }).click();
  await expect(row).toHaveCount(0);
  expect(await chain.kitty('isKittyCreator', [ACCOUNTS.other])).toBe(false);
});
