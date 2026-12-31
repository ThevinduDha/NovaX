import { it, expect } from 'vitest';
import seed from '../seed/improvements.cjs';
import { categories, languages } from '../src/lib/contracts';
import { dictionaries } from '../src/i18n/dictionary';
import {
  calculate,
  generateCopy,
  editSchema,
  priceSchema,
  rulesFor,
  selectedRules,
} from '../src/lib/listing-contract';
import type { AnalysedProduct } from '../src/lib/product-contract';
const p: AnalysedProduct = {
  productId: 'one',
  producerId: 'producer',
  analysisId: 'two',
  title: 'Cotton batik saree',
  description: 'Floral border',
  materials: 'Cotton',
  categoryId: 'batik',
  photos: [],
  originalPriceLKR: 4500,
  productionCostLKR: 2000,
  recommendedPriceLKR: 6000,
  estimatedShippingLKR: 1800,
  estimatedFeeLKR: 390,
  estimatedProfitLKR: 1810,
  lowerPriceLKR: 5500,
  upperPriceLKR: 6500,
  recommendedMarketplace: 'Etsy',
  exchangeRate: 330,
};
const rules = rulesFor(p, seed.rules, 'free');
const form = editSchema.parse({
  version: 1,
  step: 3,
  priceMode: 'system',
  finalPriceLKR: 6000,
  title: 'Example',
  description: 'Test',
  tags: 'test',
  language: 'en',
  marketplace: 'Etsy',
  accepted: [{ ruleId: rules[2].id, detail: '' }],
});
it.each(categories)(
  'offers six translated tips and generates in three languages for %s',
  (categoryId) => {
    const product = { ...p, categoryId };
    const free = rulesFor(product, seed.rules, 'free');
    expect(free).toHaveLength(6);
    expect(free.map((r) => r.locked)).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
    for (const plan of ['starter', 'premium'] as const)
      expect(rulesFor(product, seed.rules, plan).every((r) => !r.locked)).toBe(
        true,
      );
    for (const lang of languages) {
      const dict = dictionaries[lang];
      for (const rule of seed.rules.filter(
        (r) => r.categoryId === categoryId,
      )) {
        expect(dict[rule.titleKey]).toBeTruthy();
        expect(dict[rule.explanationKey]).toBeTruthy();
      }
      const copy = generateCopy(
        product,
        { name: 'Nimal', town: 'Kandy' },
        lang,
        [],
      );
      expect(copy.description).toContain('Cotton');
      expect(copy.description).toContain('Nimal');
      expect(copy.description).toContain(dict.maker);
      expect(copy.tags).toContain(dict[categoryId]);
      expect(copy.description).not.toMatch(
        /organic|certified|medical|\{material\}/i,
      );
    }
  },
);
it('specializes by product type and blocks premium or duplicated selections', () => {
  expect(rules[0].titleKey).toBe('tip.sareeLength');
  expect(
    rulesFor({ ...p, title: 'scarf' }, seed.rules, 'free')[0].titleKey,
  ).toBe('tip.measure');
  expect(
    rulesFor(
      { ...p, title: 'Shoulder bag', categoryId: 'crochet' },
      seed.rules,
      'premium',
    )[3].titleKey,
  ).toBe('tip.strap');
  for (const accepted of [
    [{ ruleId: rules[4].id, detail: '' }],
    [...form.accepted, ...form.accepted],
  ])
    expect(() => selectedRules(rules, accepted)).toThrow('forbidden');
});
it('uses confirmed details only', () => {
  const make = (detail: string) =>
    generateCopy(
      p,
      { name: 'Nimal', town: 'Kandy' },
      'en',
      selectedRules(rules, [{ ruleId: rules[0].id, detail }]),
    );
  expect(make('').description).not.toContain('dimensions');
  expect(make('5.5 m').description).toContain('5.5 m');
});
it('adds uplift once and subtracts cost once, using selected price and marketplace', () => {
  expect(calculate(p, form, rules)).toMatchObject({
    cost: 60,
    uplift: 250,
    price: 6250,
    fee: 406.25,
    profit: 1983.75,
    usd: 18.94,
  });
  expect(calculate(p, { ...form, priceMode: 'original' }, rules).price).toBe(
    4500,
  );
  expect(
    calculate(
      p,
      {
        ...form,
        priceMode: 'custom',
        marketplace: 'eBay',
        finalPriceLKR: 1000,
      },
      rules,
    ).profit,
  ).toBe(-2990);
  for (const v of [0, -1, NaN, Infinity, 1.234, '2', null])
    expect(priceSchema.safeParse(v).success).toBe(false);
});
