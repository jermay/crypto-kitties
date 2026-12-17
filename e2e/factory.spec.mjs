import { test, expect, ACCOUNTS } from './fixtures.mjs';

// The owner deployed the contracts, so it is a kitty creator; the seed made gen 0 kitties #1-#8.
test.use({ account: ACCOUNTS.owner, });

// default design (src/components/js/dna.js) with eye shape 5 (Angry)
const ANGRY_DNA = '1013934252421341';

async function openFactory(page) {
  await page.getByRole('link', { name: 'Factory', exact: true, }).click();
  await expect(page.getByRole('heading', { name: /^Kitty Factory/, })).toBeVisible();
  await page.getByRole('tab', { name: 'Cattributes', }).click();
}

// the label holds the cattribute name and its value name, e.g. "Eye Shape Angry"
const slider = (page, name) => page.getByRole('slider', { name: new RegExp(`^${name}\\b`), });

test('the sliders follow Default Kitty and Random Kitty', async ({ page, wallet, }) => {
  const eyeShape = slider(page, 'Eye Shape');
  await wallet.connect();
  await openFactory(page);
  await eyeShape.fill('5');
  await expect(eyeShape).toHaveAccessibleName('Eye Shape Angry');

  await page.getByRole('button', { name: 'Default Kitty', }).click();
  await expect(eyeShape).toHaveValue('2');
  await expect(eyeShape).toHaveAccessibleName('Eye Shape Down');

  // Random Kitty with Math.random() fixed just below 1: the highest values it picks
  await page.evaluate(() => { Math.random = () => 0.999; });
  await page.getByRole('button', { name: 'Random Kitty', }).click();
  await expect(eyeShape).toHaveValue('7');
  await expect(eyeShape).toHaveAccessibleName('Eye Shape Sleepy');
  await page.getByRole('tab', { name: 'Cat Colors', }).click();
  await expect(slider(page, 'Body Color')).toHaveValue('99');
});

test('keeps the design when leaving the page while the new kitty is on its way', async ({
  page, wallet, chain,
}) => {
  const eyeShape = slider(page, 'Eye Shape');

  await wallet.connect();
  await openFactory(page);
  await eyeShape.fill('5');
  await expect(eyeShape).toHaveAccessibleName('Eye Shape Angry');

  // automine off: the create transaction stays pending until mined
  await chain.rpc('evm_setAutomine', [false]);
  try {
    await page.getByRole('button', { name: 'Create Kitty', }).click();
    await expect(page.getByRole('button', { name: 'Create Kitty', })).toBeDisabled();

    // away and back: the design is still there
    await page.getByRole('link', { name: 'Marketplace', exact: true, }).click();
    await expect(page.getByTestId('offer-1')).toBeVisible();
    await openFactory(page);
    await expect(eyeShape).toHaveValue('5');
    await expect(eyeShape).toHaveAccessibleName('Eye Shape Angry');

    await expect.poll(async () => (await chain.rpc('txpool_status')).pending).toBe('0x1');
    await chain.rpc('evm_mine');
  } finally {
    await chain.rpc('evm_setAutomine', [true]);
  }

  await expect(page.getByText(`KittyId:9 DNA:${ANGRY_DNA}`)).toBeVisible();
  expect((await chain.kitty('getKitty', [9n]))[1]).toBe(BigInt(ANGRY_DNA));
  await expect(eyeShape).toHaveValue('5');
});
