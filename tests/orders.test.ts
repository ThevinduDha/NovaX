import { describe, expect, it } from 'vitest';
import { calculatePayment, orderInputSchema, trackingSchema } from '../src/lib/orders';

describe('order and payment rules', () => {
  it('calculates gross, fees, shipping and non-negative net payout', () => {
    expect(calculatePayment(10000, 2, 'Etsy')).toEqual({
      grossAmount: 20000, marketplaceFee: 1300, shippingDeduction: 3600, netPayout: 15100,
    });
    expect(calculatePayment(100, 1, 'eBay').netPayout).toBe(0);
  });
  it('validates simulated order and tracking input', () => {
    expect(orderInputSchema.safeParse({ listingId:'not-an-uuid', quantity:1, destinationCountry:'UK' }).success).toBe(false);
    expect(trackingSchema.safeParse({ trackingNumber:'CBX-2027/001' }).success).toBe(true);
    expect(trackingSchema.safeParse({ trackingNumber:'bad!' }).success).toBe(false);
  });
});
