import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(8000);
  const button = (name) =>
    page.getByRole('button', { name, exact: true }).first();
  const link = (name) => page.getByRole('link', { name, exact: true }).first();
  const heading = (name) =>
    page.getByRole('heading', { name, exact: true }).first().waitFor();
  const layout = async () => {
    for (const lang of ['si', 'ta', 'en']) {
      await page.locator('.toplang').selectOption(lang);
      await page.locator('html[lang=' + lang + ']').waitFor();
      for (const width of [360, 390, 430, 1440]) {
        await page.setViewportSize({ width, height: 810 });
        assert.ok(
          await page.evaluate(() => {
            const shell = document
                .querySelector('.shell')
                .getBoundingClientRect(),
              nav = document.querySelector('.nav').getBoundingClientRect();
            return (
              shell.width === Math.min(innerWidth, 520) &&
              shell.x + shell.width / 2 === innerWidth / 2 &&
              nav.x === shell.x &&
              nav.width === shell.width &&
              document.documentElement.scrollWidth <= innerWidth
            );
          }),
          lang + width,
        );
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  await page.goto(base + '/login');
  await page.locator('#identifier').fill('producer@demo.example');
  await page.locator('#password').fill('DemoOnly!26');
  await button('Log In').click();
  await page.waitForURL('**/home');
  await page.locator('#title').fill('Cotton Batik Saree');
  await page.locator('#categoryId').selectOption('batik');
  await page.locator('#description').fill('Indigo with a floral border');
  await page.locator('#materials').fill('Cotton');
  await page.locator('#originalPriceLKR').fill('14500');
  await page.locator('#productionCostLKR').fill('3000');
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles({
      name: 'cloth.png',
      mimeType: 'image/png',
      buffer: await sharp({
        create: { width: 30, height: 20, channels: 3, background: 'blue' },
      })
        .png()
        .toBuffer(),
    });
  await button('Remove photo').waitFor();
  await button('Save draft').click();
  await page.getByText('Draft saved to your account.').waitFor();
  await link('Listings').click();
  await page.getByRole('button', { name: /Saved/ }).click();
  const draft = page.locator('article').filter({ hasText: 'Cotton Batik Saree' }).first();
  await draft.locator('img').waitFor();
  await draft.getByRole('link', { name: 'Resume Editing' }).click();
  await button('Remove photo').waitFor();
  assert.equal(await page.locator('#title').inputValue(), 'Cotton Batik Saree');
  await button('Check Price').click();
  await link('Improve the Listing').click();
  await heading('Ways to Earn More');
  await layout();
  await button('Accept').click();
  await page.getByLabel(/Confirmed details/).fill('5.5 metres');
  await button('Review').click();
  await heading('Review');
  await layout();
  await page.getByLabel('Listing title').fill('Indigo saree');
  await page.getByLabel('Final selling price (LKR)').fill('18500');
  await page.getByRole('combobox', { name: 'Marketplace' }).selectOption('eBay');
  await button('Save draft').click();
  await page.getByText('Changes saved').waitFor();
  await page.reload();
  await heading('Review');
  assert.equal(
    await page.getByLabel('Listing title').inputValue(),
    'Indigo saree',
  );
  assert.equal(
    await page.getByLabel('Final selling price (LKR)').inputValue(),
    '18500',
  );
  await link('Listings').click();
  await page.getByRole('button', { name: /Saved/ }).click();
  await page
    .locator('article')
    .filter({ hasText: 'Indigo saree' })
    .first()
    .getByRole('link')
    .click();
  await heading('Review');
  const publishedReady = page.waitForResponse((res) => res.url().endsWith('/api/usage'));
  await button('Approve and publish').click();
  await publishedReady;
  await heading('Listing Published');
  await layout();
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    link('Marketplace Preview').click(),
  ]);
  await popup.getByText(/Simulated marketplace preview/).waitFor();
  assert.match(popup.url(), /\/m\/ebay\//);
  await popup
    .locator('.listing-photos img')
    .first()
    .evaluate((el) => el.decode());
  await popup.close();
  await link('Listings').click();
  await page.getByText('Indigo saree').first().waitFor();
  await layout();
  await link('View Listing').click();
  await heading('Listing Published');
  console.log(
    'PASS product photo through review, saved draft, approval, dashboard, new-tab preview and 12 locale/viewport combinations per screen',
  );
} finally {
  await browser.close();
}
