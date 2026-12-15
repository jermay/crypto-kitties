import { test, expect } from './fixtures.mjs';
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
