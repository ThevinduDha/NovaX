import { chromium } from 'playwright';
import seed from '../seed/comparables.cjs';
import sharp from 'sharp';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  const url = process.env.BASE_URL || 'http://127.0.0.1:3000';
  for (const path of new Set(seed.rows.map((row) => row.imagePath))) {
    const res = await page.request.get(url + path);
    assert.equal(res.status(), 200, path);
    assert.equal(res.headers()['content-type'], 'image/webp');
  }
  await page.goto(url + '/login');
  await page.locator('#identifier').fill('producer@demo.example');
  await page.locator('#password').fill('DemoOnly!26');
  await page.getByRole('button', { name: 'Log In' }).click();
  await page.waitForURL('**/home');
  await page.locator('#title').fill('Green tea');
  await page.locator('#categoryId').selectOption('tea');
  await page.locator('#description').fill('Green loose tea 100g');
  await page.locator('#materials').fill('green');
  await page.locator('#originalPriceLKR').fill('2100');
  await page.locator('#productionCostLKR').fill('99999');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Save draft' }).click();
  await page.getByText(/Draft saved on this device/).waitFor();
  await page.context().setOffline(false);
  await page.getByText(/Draft saved to your account/).waitFor();
  const buffer = await sharp({
    create: { width: 20, height: 10, channels: 3, background: 'green' },
  })
    .png()
    .toBuffer();
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles({ name: 'tea.png', mimeType: 'image/png', buffer });
  await page.getByRole('button', { name: 'Remove photo' }).waitFor();
  await page.getByRole('button', { name: 'Check Price' }).click();
  await page.getByText(/Costs exceed/).waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByRole('link', { name: 'Improve the Listing' }).click();
  await page.getByRole('heading', { name: 'Ways to Earn More' }).waitFor();
  await page.getByRole('heading', { name: 'Green tea', exact: true }).waitFor();
  assert.match(page.url(), /improvements\/.+\?analysisId=.+/);
  await page.getByRole('link', { name: 'Back' }).click();
  await page.getByText(/Costs exceed/).waitFor();
  for (const language of ['si', 'ta', 'en']) {
    await page.locator('.toplang').selectOption(language);
    await page.locator('html[lang=' + language + ']').waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.getByRole('button', { name: 'Back' }).click();
  await page.locator('#title').fill('Cotton Batik Saree');
  await page.locator('#description').fill('Handmade batik');
  await page.locator('#categoryId').selectOption('batik');
  await page.locator('#materials').fill('Cotton');
  const check = page.getByRole('button', { name: 'Check Price' });
  const back = page.getByRole('button', { name: 'Back' });
  await check.click();
  await page.locator('article').first().waitFor();
  assert.equal(await page.locator('article').count(), 5);
  for (const card of await page.locator('article').all()) {
    assert.match(await card.innerText(), /cotton.*(saree|sari)/i);
    assert.match(await card.innerText(), /Heuristic match score/);
  }
  const cards = page.locator('.sample-card');
  const first = cards.first().locator('.sample-trigger');
  for (const card of await cards.all()) {
    const img = card.locator('.sample-trigger img');
    await img.scrollIntoViewIfNeeded();
    await img.evaluate((el) => el.decode());
    assert.match(await img.getAttribute('src'), /batik\/.*-saree\.webp$/);
  }
  assert.equal(
    await cards.evaluateAll(
      (els) => new Set(els.map((el) => el.offsetLeft)).size,
    ),
    1,
  );
  await first.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText(/not a live listing/).waitFor({ state: 'attached' });
  await dialog.locator('img').evaluate((el) => el.decode());
  await dialog.locator('summary').click();
  await page.keyboard.press('Escape');
  await page.reload();
  await first.waitFor();
  await page.setViewportSize({ width: 1280, height: 960 });
  await first.scrollIntoViewIfNeeded();
  await first.locator('img').evaluate((el) => el.decode());
  assert.equal(
    await cards.evaluateAll(
      (els) => new Set(els.map((el) => el.offsetLeft)).size,
    ),
    1,
  );
  if (process.env.CATALOG_SCREENSHOT)
    await page
      .locator('.sample-section')
      .screenshot({
        style: '.nav { visibility: hidden !important }',
        path: process.env.CATALOG_SCREENSHOT,
      });
  await first.click();
  await dialog.getByRole('button', { name: 'Close preview' }).click();
  await first.locator('img').evaluate((img) => {
    img.src = '/images/comparables/missing-test.webp';
  });
  await first.locator('img[src="/samples/batik.svg"]').waitFor();
  await first.locator('img').evaluate((el) => el.decode());
  await page.setViewportSize({ width: 390, height: 844 });
  await back.click();
  await page.locator('#title').fill('Cotton Batik Shirt');
  await check.click();
  await page.getByText(/This tentative price/).waitFor();
  await page
    .getByText(/Low relevance/)
    .first()
    .waitFor();
  await back.click();
  await page.locator('#title').fill('Cotton Batik Umbrella');
  await check.click();
  await page.getByText(/No suitable direct matches/).waitFor();
  assert.equal(await page.getByText('Suggested Price').count(), 0);
  console.log('PASS mobile offline draft, sync, loss warning and handoff');
} finally {
  await browser.close();
}
