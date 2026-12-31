import { z } from 'zod';
import { categories } from './contracts';

const amount = z.number().finite().max(1e9).multipleOf(0.01);
export const draft = z.object({
  title: z.string().trim().max(150),
  categoryId: z.enum(categories).or(z.literal('')),
  description: z.string().trim().max(3000),
  materials: z.string().trim().max(500),
  originalPriceLKR: amount.positive().nullable(),
  productionCostLKR: amount.nonnegative().nullable(),
});
export const complete = draft.extend({
  title: draft.shape.title.min(1),
  categoryId: z.enum(categories),
  description: draft.shape.description.min(1),
  materials: draft.shape.materials.min(1),
  originalPriceLKR: amount.positive(),
  productionCostLKR: amount.nonnegative(),
});
export type Details = z.infer<typeof complete>;
export type Photo = {
  id: string;
  url: string;
  mimeType: string;
  displayOrder: number;
};
export type AnalysedProduct = Details & {
  productId: string;
  analysisId: string;
  producerId: string;
  photos: Photo[];
  recommendedPriceLKR: number;
  lowerPriceLKR: number;
  upperPriceLKR: number;
  estimatedFeeLKR: number;
  estimatedShippingLKR: number;
  estimatedProfitLKR: number;
  recommendedMarketplace: string;
  exchangeRate: number;
};
