/**
 * Page helpers shared by the smoke tests.
 */
import { expect } from '@playwright/test';

/**
 * The breed list shows one kitty at a time (not in id order):
 * pages through it until kitty `id` is shown.
 */
export async function showInBreedList(page, id) {
  const kitty = page.getByRole('button', { name: new RegExp(`^#${id} Gen`), });
  const prev = page.getByRole('button', { name: 'Prev Kitty', });
  const next = page.getByRole('button', { name: 'Next Kitty', });
  // wait until the list shows a kitty (kitties load after connecting)
  await expect(page.getByRole('button', { name: /^#\d+ Gen/, }).first()).toBeVisible();

  // to the start of the list, then forward until the kitty shows: one click at a time
  /* eslint-disable no-await-in-loop */
  while (await prev.isEnabled()) await prev.click();
  while (!(await kitty.isVisible()) && await next.isEnabled()) await next.click();
  /* eslint-enable no-await-in-loop */
  await expect(kitty).toBeVisible();
}
