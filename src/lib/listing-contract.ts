import { z } from 'zod';
import type { ImprovementRule } from '@prisma/client';
import { languages, plans, type PlanId, type Language } from './contracts';
import type { AnalysedProduct, Photo } from './product-contract';
import { assumptions } from './market';
import { productType } from './product-types';
import { translate } from '../i18n/dictionary';

export const priceSchema = z
  .number()
  .finite()
  .positive()
  .max(1e9)
  .multipleOf(0.01);
export const editSchema = z
  .object({
    version: z.number().int().positive(),
    step: z.union([z.literal(3), z.literal(4)]),
    priceMode: z.enum(['system', 'original', 'custom']),
    finalPriceLKR: priceSchema,
    title: z.string().trim().max(240),
    description: z.string().trim().max(10000),
    tags: z.string().trim().max(1000),
    marketplace: z.enum(['Etsy', 'eBay']),
    language: z.enum(languages),
    accepted: z
      .array(
        z
          .object({
            ruleId: z.string().max(120),
            detail: z.string().trim().max(600),
          })
          .strict(),
      )
      .max(12),
  })
  .strict();
export type Edit = z.infer<typeof editSchema>;
export type Rule = ImprovementRule & { locked: boolean };
export type Maker = { name: string; town: string };
export type Workspace = {
  product: AnalysedProduct;
  form: Edit;
  rules: Rule[];
  maker: Maker;
  canGenerate: boolean;
  generationMode: string;
  listingId: string | null;
};
export type PublishedListing = {
  listingId: string;
  productId: string;
  analysisId: string;
  producerId: string;
  title: string;
  photo: Photo | null;
  photos: Photo[];
  finalPriceLKR: number;
  currency: 'LKR';
  marketplace: string;
  status: 'LIVE';
  approvedAt: string;
  publishedAt: string;
  categoryId: string;
  description: string;
  tags: string;
  producerName: string;
  town: string;
  exchangeRate: number;
  language: string;
  soldCount?: number;
  totalEarned?: number;
  pendingEarnings?: number;
};
export type Saved = {
  productId: string;
  title: string;
  photo: Photo | null;
  updatedAt: string;
} & (
  | { analysisId: null; step: 1; stale: false }
  | { analysisId: string; step: number; stale: boolean }
);
export type Dashboard = { listed: PublishedListing[]; saved: Saved[] };

export function rulesFor(
  product: AnalysedProduct,
  rows: ImprovementRule[],
  plan: PlanId,
) {
  const type = productType(
    product.categoryId,
    product.title,
    product.description,
  );
  const slots = new Map<number, ImprovementRule>();
  for (const r of rows) {
    if (
      r.categoryId !== product.categoryId ||
      (r.productType && r.productType !== type)
    )
      continue;
    if (!slots.has(r.displayOrder) || r.productType)
      slots.set(r.displayOrder, r);
  }
  return [...slots.values()]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((r, i) => ({ ...r, locked: r.premium && i >= plans[plan].tips }));
}
export function selectedRules(rules: Rule[], accepted: Edit['accepted']) {
  const seen = new Set<string>();
  return accepted.map(({ ruleId, detail }) => {
    const rule = rules.find((r) => r.id === ruleId);
    if (!rule || rule.locked || seen.has(ruleId)) throw Error('forbidden');
    seen.add(ruleId);
    return { ...rule, detail };
  });
}
const round = (n: number) => Math.round(n * 100) / 100;
export function calculate(p: AnalysedProduct, form: Edit, rules: Rule[]) {
  const selected = selectedRules(rules, form.accepted);
  const cost = round(selected.reduce((s, r) => s + r.costLKR, 0));
  const uplift = round(selected.reduce((s, r) => s + r.upliftLKR, 0));
  const suggested = round(p.recommendedPriceLKR + uplift);
  const price =
    form.priceMode === 'system'
      ? suggested
      : form.priceMode === 'original'
        ? p.originalPriceLKR
        : form.finalPriceLKR;
  const fee = round(price * assumptions.fees[form.marketplace]);
  return {
    cost,
    uplift,
    suggested,
    price,
    fee,
    profit: round(
      price - p.productionCostLKR - cost - fee - p.estimatedShippingLKR,
    ),
    usd: round(price / p.exchangeRate),
  };
}

export function generateCopy(
  p: AnalysedProduct,
  maker: Maker,
  language: Language,
  chosen: ReturnType<typeof selectedRules>,
) {
  const t = (key: string) => translate(language, key);
  const type = productType(p.categoryId, p.title, p.description);
  const kind = type ? t('type.' + type) : t(p.categoryId);
  const heading = t('copy.' + p.categoryId).replace(
    /\{type\}|\{material\}/g,
    (key) => (key === '{type}' ? kind : p.materials),
  );
  const details = chosen
    .filter((r) => r.detail)
    .map((r) => t(r.titleKey) + ' — ' + r.detail);
  const title = [p.title, kind, t(p.categoryId)]
    .filter(
      (part, i, all) =>
        all.indexOf(part) === i &&
        (!i || !p.title.toLowerCase().includes(part.toLowerCase())),
    )
    .join(' · ')
    .slice(0, 240);
  const tags = [
    ...new Set([
      kind,
      t(p.categoryId),
      ...p.materials.split(',').map((x) => x.trim()),
      p.title,
    ]),
  ]
    .filter(Boolean)
    .join(', ');
  const description = [
    heading,
    p.description,
    ...details,
    t('maker') + ' — ' + maker.name + ', ' + maker.town,
  ].join('\n\n');
  return { title, description, tags };
}
