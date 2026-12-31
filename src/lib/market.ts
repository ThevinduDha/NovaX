import { productType } from './product-types';
import type { ComparableListing } from '@prisma/client';
import type { Details } from './product-contract';

export const assumptions = {
  rate: 330,
  shipping: 1800,
  fees: { Etsy: 0.065, eBay: 0.13 },
  weights: { type: 40, category: 25, material: 20, keyword: 10, size: 5 },
};
const aliases: Record<string, string> = {
  තේ: 'tea',
  தேநீர்: 'tea',
  தேயிலை: 'tea',
  කපු: 'cotton',
  பருத்தி: 'cotton',
  மரம்: 'wood',
  ලී: 'wood',
  කුරුඳු: 'cinnamon',
  பட்டை: 'cinnamon',
  මැටි: 'clay',
  களிமண்: 'clay',
  රිදී: 'silver',
  வெள்ளி: 'silver',
  සේද: 'silk',
  பட்டு: 'silk',
  බෑගය: 'bag',
  பை: 'bag',
  කළු: 'black',
  கருப்பு: 'black',
};
function tokens(s: string) {
  return new Set(
    s
      .normalize('NFKC')
      .toLowerCase()
      .split(/[^\p{L}\p{M}]+/u)
      .filter((w) => w && !['cm', 'mm', 'g', 'kg'].includes(w))
      .map((w) => (Object.hasOwn(aliases, w) ? aliases[w] : w)),
  );
}
function quantity(s: string) {
  const m = s.toLowerCase().match(/(\d+(?:\.\d+)?)\s*(kg|g|cm|mm)\b/);
  if (m && Number.isFinite(+m[1] * 1000) && +m[1] > 0)
    return {
      unit: m[2].endsWith('g') ? 'g' : 'cm',
      value: +m[1] * (m[2] === 'kg' ? 1000 : m[2] === 'mm' ? 0.1 : 1),
    };
}
export function percentile(sorted: number[], p: number) {
  const x = (sorted.length - 1) * p,
    i = Math.floor(x);
  return sorted[i] + (sorted[Math.ceil(x)] - sorted[i]) * (x - i);
}
const money = (x: number) => Math.round(x * 100) / 100;
export const algorithmVersion = 'sample-v2';
export function compare(p: Details, rows: ComparableListing[]) {
  const w = assumptions.weights;
  const type = productType(p.categoryId, p.title, p.description);
  const text = [p.title, p.description, p.materials].join(' ');
  const words = tokens(text),
    size = quantity(text),
    materials = tokens(p.materials);
  const ranked = rows
    .filter(
      (r) =>
        r.categoryId === p.categoryId &&
        Number.isFinite(r.priceUSD) &&
        r.priceUSD > 0,
    )
    .map((listing) => {
      // Keep the original scoring vocabulary independent of merchandising copy.
      const matchTitle = listing.matchTitle ?? listing.title;
      const direct =
        !!type && productType(listing.categoryId, matchTitle) === type;
      const keys = tokens(listing.keywords + ' ' + matchTitle);
      keys.delete(p.categoryId);
      const keyword =
        [...keys].filter((k) => words.has(k)).length / Math.max(1, keys.size);
      const tags = tokens(listing.materials);
      const material = Number(
        [...tags].some((k) => materials.has(k) || tokens(p.title).has(k)),
      );
      const q = quantity(listing.size);
      const ratio =
        q && size && q.unit === size.unit
          ? Math.min(q.value, size.value) / Math.max(q.value, size.value)
          : null;
      const materialWeight = tags.size && materials.size ? w.material : 0;
      const keywordWeight = keys.size && words.size ? w.keyword : 0;
      const sizeWeight = ratio === null ? 0 : w.size;
      const total =
        w.type + w.category + materialWeight + keywordWeight + sizeWeight;
      const raw =
        (Number(direct) * w.type +
          w.category +
          material * materialWeight +
          keyword * keywordWeight +
          (ratio ?? 0) * sizeWeight) /
        total;
      // Category-only alternatives cannot qualify as close matches, even with identical materials.
      const score = direct ? raw : Math.min(raw, w.category / 100);
      const reasons = [
        direct ? 'sameType' : 'alternative',
        'categoryId',
        material && materialWeight && 'materials',
        keyword && 'keyword',
        ratio && ratio >= 0.8 && 'size',
      ]
        .filter(Boolean)
        .join(',');
      return { listing, score, reasons, direct, material, ratio };
    })
    .sort(
      (a, b) => b.score - a.score || a.listing.id.localeCompare(b.listing.id),
    );
  // Keep bulk packs out of unit-price estimates. Prefer comparable quantities
  // and the requested material when there are enough examples.
  const direct = ranked.filter(
    (m) => m.direct && (m.ratio === null || m.ratio >= 0.5),
  );
  const close = direct.filter((m) => m.ratio === null || m.ratio >= 0.8);
  const pool = close.length >= 4 ? close : direct;
  const sameMaterial = pool.filter((m) => m.material);
  const selected = (sameMaterial.length >= 4 ? sameMaterial : pool).slice(0, 5);
  const alternatives =
    selected.length < 4
      ? ranked.filter((m) => !m.direct).slice(0, 5 - selected.length)
      : [];
  return { selected, alternatives };
}
export function analyse(p: Details, rows: ComparableListing[]) {
  const { rate, shipping, fees } = assumptions;
  const { selected, alternatives } = compare(p, rows);
  if (!selected.length)
    return {
      preview: { exchangeRate: rate, matches: alternatives },
      recommendedPriceLKR: null,
    };
  const prices = selected.map((m) => m.listing.priceUSD).sort((a, b) => a - b);
  const price = (p: number) => money(percentile(prices, p) * rate);
  const lowerPriceLKR = price(0.25),
    upperPriceLKR = price(0.75),
    recommendedPriceLKR = price(0.5);
  const strength =
    selected.reduce((s, m) => s + m.score, 0) / Math.max(1, selected.length);
  const spread = (upperPriceLKR - lowerPriceLKR) / recommendedPriceLKR;
  const index =
    Math.min(1, selected.length / 5) * (0.7 * strength + 0.3 / (1 + spread));
  const demand =
    index >= 0.65 ? 'highDemand' : index >= 0.35 ? 'mediumDemand' : 'lowDemand';
  const monthlySales = {
    highDemand: '9–15',
    mediumDemand: '4–8',
    lowDemand: '0–3',
  }[demand];
  const preferred = ['tea', 'spices', 'herbal'].includes(p.categoryId)
    ? 'eBay'
    : 'Etsy';
  const [best] = (['Etsy', 'eBay'] as const)
    .map((market) => {
      const feeRate = fees[market],
        estimatedFeeLKR = money(recommendedPriceLKR * feeRate);
      const estimatedProfitLKR = money(
        recommendedPriceLKR - p.productionCostLKR - estimatedFeeLKR - shipping,
      );
      const support = selected.reduce(
        (s, m) => s + (m.listing.marketplace === market ? m.score : 0),
        0,
      );
      const rank =
        support +
        Number(preferred === market) +
        (estimatedProfitLKR / recommendedPriceLKR) * 4;
      return {
        rank,
        values: {
          recommendedMarketplace: market,
          feeRate,
          estimatedFeeLKR,
          estimatedProfitLKR,
        },
      };
    })
    .sort((a, b) => b.rank - a.rank);
  return {
    ...best.values,
    lowerPriceLKR,
    upperPriceLKR,
    recommendedPriceLKR,
    estimatedShippingLKR: shipping,
    exchangeRate: rate,
    demand,
    monthlySales,
    explanation:
      best.values.recommendedMarketplace === preferred
        ? 'marketFit'
        : 'marketValue',
    algorithmVersion,
    matches: {
      create: [...selected, ...alternatives].map(
        ({ listing, score, reasons }) => ({
          listingId: listing.id,
          score,
          reasons,
        }),
      ),
    },
  };
}
