import { test, expect, ACCOUNTS } from './fixtures.mjs';
import { showInBreedList } from './helpers.mjs';

// The buyer owns #6 and #7 (gen 0); the seed made #1-#8, so the first kitten is #9.
test('breeds two own kitties; the mum is ready again after her cooldown', async ({
  page, wallet, advanceTime,
}) => {
  await wallet.connect();
  await page.getByRole('link', { name: 'Breed', exact: true, }).click();
  await expect(page.getByRole('heading', { name: 'Breed Your Kitties', })).toBeVisible();

  await showInBreedList(page, 6);
  await expect(page.getByText('Ready', { exact: true, })).toBeVisible();
  await page.getByRole('button', { name: 'Set as Mum', }).click();
  await showInBreedList(page, 7);
  await page.getByRole('button', { name: 'Set as Dad', }).click();

  await page.getByRole('button', { name: 'Give them some privacy', }).click();
  const kittenBox = page.getByRole('heading', { name: 'A new kitten is born!', }).locator('..');
  await expect(kittenBox.getByRole('button', { name: /^#9 Gen 1/, })).toBeVisible();

  // back to the list: #6 is resting (gen 0 cooldown: 1 minute)
  await page.getByRole('button', { name: 'Breed Different Kitties', }).click();
  await showInBreedList(page, 6);
  await expect(page.getByText('Not Ready: On Cooldown')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Set as Mum', })).toBeDisabled();

  await advanceTime(3 * 60);
  await expect(page.getByText('Ready', { exact: true, })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Set as Mum', })).toBeEnabled();
});

test('keeps the breeding round when leaving the page while the kitten is on its way', async ({
  page, wallet, chain,
}) => {
  const parent = (type) => page.getByRole('heading', { name: type, exact: true, }).locator('..');
  await wallet.connect();
  await page.getByRole('link', { name: 'Breed', exact: true, }).click();
  await showInBreedList(page, 6);
  await page.getByRole('button', { name: 'Set as Mum', }).click();
  await showInBreedList(page, 7);
  await page.getByRole('button', { name: 'Set as Dad', }).click();

  // automine off: the breed transaction stays pending until mined
  await chain.rpc('evm_setAutomine', [false]);
  try {
    await page.getByRole('button', { name: 'Give them some privacy', }).click();
    await expect(page.getByRole('button', { name: 'Breeding...', })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Set as Dad', })).toBeDisabled();

    // away and back: still the same round
    await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
    await expect(page.getByTestId('offer-1')).toBeVisible();
    await page.getByRole('link', { name: 'Breed', exact: true, }).click();
    await expect(page.getByRole('button', { name: 'Breeding...', })).toBeDisabled();
    await expect(parent('Mum').getByRole('button', { name: /^#6 Gen 0/, })).toBeVisible();
    await expect(parent('Dad').getByRole('button', { name: /^#7 Gen 0/, })).toBeVisible();

    await expect.poll(async () => (await chain.rpc('txpool_status')).pending).toBe('0x1');
    await chain.rpc('evm_mine');
  } finally {
    await chain.rpc('evm_setAutomine', [true]);
  }

  const kittenBox = page.getByRole('heading', { name: 'A new kitten is born!', }).locator('..');
  await expect(kittenBox.getByRole('button', { name: /^#9 Gen 1/, })).toBeVisible();
  await expect(parent('Mum').getByRole('button', { name: /^#6 Gen 0/, })).toBeVisible();
  await expect(parent('Dad').getByRole('button', { name: /^#7 Gen 0/, })).toBeVisible();
});

test.describe('as the owner (no sire offers from others)', () => {
  test.use({ account: ACCOUNTS.owner, });

  test('an empty list says so and nothing can be set as a parent (#118)', async ({ page, wallet, }) => {
    await wallet.connect();
    await page.getByRole('link', { name: 'Breed', exact: true, }).click();
    await expect(page.getByRole('button', { name: /^#\d+ Gen/, }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Sire Offers', }).click();
    await expect(page.getByText('No sire offers')).toBeVisible();
    await expect(page.getByText('Ready', { exact: true, })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Set as Mum', })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Set as Dad', })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Next Kitty', })).toBeDisabled();
  });
});

test('shows the last kitty when the one shown leaves the list (#118)', async ({
  page, wallet, chain,
}) => {
  // the buyer sees the owner's sire offers #4 and #5
  await wallet.connect();
  await page.getByRole('link', { name: 'Breed', exact: true, }).click();
  await page.getByRole('button', { name: 'Sire Offers', }).click();
  await page.getByRole('button', { name: 'Next Kitty', }).click();
  const shown = page.getByRole('button', { name: /^#[45] Gen/, });
  const shownId = Number((await shown.textContent()).match(/^#(\d+)/)[1]);
  const otherId = shownId === 4 ? 5 : 4;

  // the owner, outside the app, withdraws the offer shown
  await chain.sendMarket(ACCOUNTS.owner, 'removeOffer', [BigInt(shownId)]);

  await expect(page.getByRole('button', { name: new RegExp(`^#${otherId} Gen`), })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Set as Dad', })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Next Kitty', })).toBeDisabled();
});

test('a resting kitty\'s details say when it is ready to breed again', async ({ page, wallet, }) => {
  await wallet.connect();
  await page.getByRole('link', { name: 'Breed', exact: true, }).click();
  await showInBreedList(page, 6);
  await page.getByRole('button', { name: 'Set as Mum', }).click();
  await showInBreedList(page, 7);
  await page.getByRole('button', { name: 'Set as Dad', }).click();
  await page.getByRole('button', { name: 'Give them some privacy', }).click();
  await expect(page.getByRole('heading', { name: 'A new kitten is born!', })).toBeVisible();

  await page.getByRole('link', { name: 'My Kitties', exact: true, }).click();
  const kitty = page.getByTestId('kitty-6');
  await kitty.getByRole('button', { name: /^#6 Gen 0/, }).click();
  await expect(kitty.getByText('Ready to breed in a minute')).toBeVisible();
  await expect(kitty.getByText('Eye Shape:', { exact: false, })).toBeVisible();

  // closes again
  await kitty.getByRole('button', { name: /^#6 Gen 0/, }).click();
  await expect(kitty.getByText('Eye Shape:', { exact: false, })).toBeHidden();
});
