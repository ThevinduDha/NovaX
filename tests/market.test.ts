import { expect, it } from 'vitest';
import { productType } from '../src/lib/product-types';
import seed from '../seed/comparables.cjs';
import { analyse, compare, percentile } from '../src/lib/market';
import { complete } from '../src/lib/product-contract';
import { categories } from '../src/lib/contracts';
const p = complete.parse({
  title: 'black tea',
  categoryId: 'tea',
  description: '100g',
  materials: 'black',
  originalPriceLKR: 5000,
  productionCostLKR: 1200,
});
const rows = [10, 20, 30, 40, 50].map((priceUSD, i) => ({
  priceUSD,
  id: String(i),
  categoryId: 'tea',
  title: 'black tea',
  keywords: 'black tea',
  materials: 'black',
  size: i === 2 ? '100g' : '200g',
  marketplace: 'eBay',
  imagePath: '',
  sample: true,
  sourceUrl: null,
}));
it('interpolates quartiles and even medians', () => {
  expect(percentile([1, 2, 3, 4], 0.25)).toBe(1.75);
  expect(percentile([1, 2, 3, 4], 0.5)).toBe(2.5);
});
it('ranks matching sizes and converts quartiles, costs and fees', () => {
  const a = analyse(p, rows);
  expect(a.matches.create[0].listingId).toBe('2');
  expect([a.lowerPriceLKR, a.recommendedPriceLKR, a.upperPriceLKR]).toEqual([
    6600, 9900, 13200,
  ]);
  expect(a.estimatedProfitLKR).toBe(9900 - 1200 - 1287 - 1800);
  expect(
    analyse({ ...p, productionCostLKR: 99999 }, rows).estimatedProfitLKR,
  ).toBeLessThan(0);
});
it('handles sparse, invalid and unrelated samples', () => {
  expect(analyse(p, rows.slice(0, 1)).recommendedPriceLKR).toBe(3300);
  expect(
    analyse(p, [{ ...rows[0], priceUSD: NaN }]).recommendedPriceLKR,
  ).toBeNull();
  expect(
    analyse({ ...p, categoryId: 'other' }, rows).recommendedPriceLKR,
  ).toBeNull();
});
it('uses Sinhala and Tamil mappings', () => {
  for (const title of ['කළු තේ', 'கருப்பு தேநீர்']) {
    expect(
      compare({ ...p, title, materials: title }, rows).selected[0].score,
    ).toBe(1);
  }
});
it('validates every category and rejects invalid prices', () => {
  for (const categoryId of categories)
    expect(complete.safeParse({ ...p, categoryId }).success).toBe(true);
  for (const originalPriceLKR of [0, -1, 1.234, Infinity, null, '123'])
    expect(complete.safeParse({ ...p, originalPriceLKR }).success).toBe(false);
});
const samples = seed.rows;
it('identifies every seeded sample with stable IDs and diverse categories', () => {
  expect(samples.length).toBeGreaterThan(108);
  expect(new Set(samples.map((r) => r.id)).size).toBe(samples.length);
  for (const category of categories) {
    const types = new Set(
      samples
        .filter((r) => r.categoryId === category)
        .map((r) => productType(category, r.title)),
    );
    expect(types.has(null), category).toBe(false);
    expect(types.size).toBeGreaterThanOrEqual(5);
  }
});
it.each([
  ['batik', 'Cotton Batik Saree', 'saree', 'cotton'],
  ['crochet', 'Handmade Crochet Shoulder Bag', 'bag', 'cotton'],
  ['wood', 'Wooden mask', 'mask', 'wood'],
  ['wood', 'Handmade Wooden Elephant', 'figurine', 'teak'],
  ['pottery', 'Handmade Clay Flower Pot', 'flowerPot', 'clay'],
  ['pottery', 'Clay Vase', 'vase', 'clay'],
  ['jewellery', 'Silver necklace', 'necklace', 'silver'],
  ['spices', 'Cinnamon Sticks 100g', 'cinnamonSticks', 'cinnamon'],
  ['tea', 'Green tea', 'greenTea', 'green'],
  ['herbal', 'Neem soap', 'soap', 'neem'],
  ['other', 'Reed basket', 'basket', 'reed'],
])('prioritizes %s %s', (categoryId, title, type, materials) => {
  const details = complete.parse({
    ...p,
    title,
    materials,
    description: 'handmade',
    categoryId,
  });
  const { selected, alternatives } = compare(details, samples);
  expect(selected.length).toBeGreaterThan(0);
  for (const m of selected)
    expect(productType(categoryId, m.listing.title)).toBe(type);
  if (type === 'saree')
    expect(selected.map((m) => m.listing.materials)).toEqual(
      Array(5).fill('cotton'),
    );
  if (type === 'cinnamonSticks')
    expect(selected.every((m) => m.listing.size === '100g')).toBe(true);
  expect(alternatives.every((m) => m.score <= 0.25)).toBe(true);
});
it('resolves aliases, multilingual titles and description fallback', () => {
  for (const title of ['සාරිය', 'புடவை', 'சேலை', 'sari'])
    expect(productType('batik', title)).toBe('saree');
  expect(productType('wood', 'handmade', 'වෙස් මුහුණ')).toBe('mask');
  expect(productType('crochet', 'கைப்பை')).toBe('bag');
  expect(productType('pottery', 'பூந்தொட்டி')).toBe('flowerPot');
  expect(productType('batik', 'Batik scarf', 'matches a saree')).toBe('scarf');
});
it('never prices a saree using other cotton goods', () => {
  const details = complete.parse({
    ...p,
    title: 'Batik sari',
    categoryId: 'batik',
    materials: 'cotton',
    description: 'cotton',
  });
  const unrelated = samples.filter(
    (r) =>
      r.categoryId === 'batik' && productType('batik', r.title) !== 'saree',
  );
  const preview = analyse(details, unrelated);
  expect(preview.recommendedPriceLKR).toBeNull();
  expect(preview.preview?.matches.every((m) => m.score <= 0.25)).toBe(true);
  const direct = {
    ...rows[0],
    categoryId: 'batik',
    title: 'cotton saree',
    materials: 'cotton',
    priceUSD: 70,
  };
  const a = analyse(details, [direct, ...unrelated]);
  expect(a.recommendedPriceLKR).toBe(70 * 330);
  expect(a.matches?.create[0].listingId).toBe(direct.id);
  expect(
    a.matches?.create
      .slice(1)
      .every((m) => m.reasons.startsWith('alternative')),
  ).toBe(true);
});
