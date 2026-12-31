import { expect, it } from 'vitest';
import sharp from 'sharp';
import { access } from 'node:fs/promises';
import seed from '../seed/comparables.cjs';
import { productType } from '../src/lib/product-types';
import { analyse } from '../src/lib/market';
import { complete } from '../src/lib/product-contract';
import { dictionaries } from '../src/i18n/dictionary';

it('resolves every sample to a decodable, type-specific local photo and localized copy', async () => {
  const seen = new Map();
  for (const row of seed.rows) {
    const type = productType(row.categoryId, row.title);
    expect(type).toBe(productType(row.categoryId, row.matchTitle));
    expect(
      row.imagePath.startsWith('/images/comparables/' + row.categoryId + '/'),
    ).toBe(true);
    expect(row.description.length).toBeGreaterThan(20);
    const slug = row.imagePath.split('/').pop().split('.')[0];
    for (const dictionary of Object.values(dictionaries))
      expect(dictionary['design.' + slug]).toBeTruthy();
    if (seen.has(row.imagePath)) {
      expect(seen.get(row.imagePath)).toBe(type);
      continue;
    }
    seen.set(row.imagePath, type);
    const { info } = await sharp('public' + row.imagePath)
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(info.width).toBe(info.height);
    expect(info.width).toBeGreaterThanOrEqual(300);
    await access('public/samples/' + row.categoryId + '.svg');
  }
  expect(seen.size).toBe(86);
});
it('preserves rankings, scores and calculations across catalog copy changes', () => {
  const original = seed.rows.map((row) => ({
    ...row,
    title: row.matchTitle,
    matchTitle: null,
  }));
  for (const r of seed.rows) {
    const p = complete.parse({
      categoryId: r.categoryId,
      title: r.matchTitle,
      materials: r.materials,
      description: r.keywords,
      originalPriceLKR: 3000,
      productionCostLKR: 1000,
    });
    expect(analyse(p, seed.rows)).toEqual(analyse(p, original));
  }
});
