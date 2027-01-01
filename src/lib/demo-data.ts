import { db } from './db';
import { assumptions } from './market';
import { orderSteps, calculatePayment } from './orders';

type DemoTemplate = {
  title: string;
  material: string;
  image: string;
  unitUsd: number;
  quantity: number;
  country: string;
  marketplace: 'Etsy' | 'eBay';
};

const templates: Record<string, DemoTemplate[]> = {
  batik: [
    { title: 'Handmade Cotton Batik Saree', material: 'cotton', image: '/images/comparables/batik/teal-saree.webp', unitUsd: 48, quantity: 2, country: 'United Kingdom', marketplace: 'Etsy' },
    { title: 'Traditional Batik Sarong', material: 'cotton', image: '/images/comparables/batik/sarong.webp', unitUsd: 35, quantity: 1, country: 'Australia', marketplace: 'Etsy' },
    { title: 'Handcrafted Batik Scarf', material: 'silk', image: '/images/comparables/batik/gold-scarf.webp', unitUsd: 25, quantity: 3, country: 'Germany', marketplace: 'Etsy' },
  ],
  crochet: [
    { title: 'Openwork Cotton Crochet Tote Bag', material: 'cotton', image: '/images/comparables/crochet/tote.webp', unitUsd: 32, quantity: 2, country: 'United States', marketplace: 'Etsy' },
    { title: 'Pastel Crochet Baby Blanket', material: 'acrylic', image: '/images/comparables/crochet/blanket.webp', unitUsd: 58, quantity: 1, country: 'Canada', marketplace: 'Etsy' },
    { title: 'Crochet Teddy Bear Toy', material: 'cotton', image: '/images/comparables/crochet/bear.webp', unitUsd: 24, quantity: 3, country: 'France', marketplace: 'Etsy' },
  ],
  wood: [
    { title: 'Carved Teak Elephant Figurine', material: 'teak', image: '/images/comparables/wood/elephant.webp', unitUsd: 42, quantity: 1, country: 'United Kingdom', marketplace: 'Etsy' },
    { title: 'Polished Mahogany Bowl', material: 'mahogany', image: '/images/comparables/wood/wood-bowl.webp', unitUsd: 36, quantity: 2, country: 'Australia', marketplace: 'Etsy' },
    { title: 'Coconut Wood Serving Spoon', material: 'coconut', image: '/images/comparables/wood/spoon.webp', unitUsd: 18, quantity: 4, country: 'Germany', marketplace: 'Etsy' },
  ],
  pottery: [
    { title: 'Tall Handmade Clay Vase', material: 'clay', image: '/images/comparables/pottery/vase.webp', unitUsd: 38, quantity: 1, country: 'United States', marketplace: 'Etsy' },
    { title: 'Terracotta Planter with Saucer', material: 'terracotta', image: '/images/comparables/pottery/planter.webp', unitUsd: 29, quantity: 2, country: 'Netherlands', marketplace: 'Etsy' },
    { title: 'Blue Glazed Ceramic Cup', material: 'ceramic', image: '/images/comparables/pottery/cup.webp', unitUsd: 16, quantity: 4, country: 'Japan', marketplace: 'Etsy' },
  ],
  jewellery: [
    { title: 'Fine Silver Chain Necklace', material: 'silver', image: '/images/comparables/jewellery/chain.webp', unitUsd: 64, quantity: 1, country: 'United Kingdom', marketplace: 'Etsy' },
    { title: 'Brass Bead Bracelet', material: 'brass', image: '/images/comparables/jewellery/beads.webp', unitUsd: 27, quantity: 2, country: 'Australia', marketplace: 'Etsy' },
    { title: 'Copper Pendant on Cord', material: 'copper', image: '/images/comparables/jewellery/pendant.webp', unitUsd: 22, quantity: 3, country: 'Germany', marketplace: 'Etsy' },
  ],
  spices: [
    { title: 'Selected Ceylon Cinnamon Sticks', material: 'cinnamon', image: '/images/comparables/spices/premium.webp', unitUsd: 21, quantity: 5, country: 'United States', marketplace: 'eBay' },
    { title: 'Whole Black Peppercorns', material: 'pepper', image: '/images/comparables/spices/pepper.webp', unitUsd: 15, quantity: 4, country: 'Australia', marketplace: 'eBay' },
    { title: 'Ground Turmeric Powder', material: 'turmeric', image: '/images/comparables/spices/powder.webp', unitUsd: 12, quantity: 6, country: 'Germany', marketplace: 'eBay' },
  ],
  tea: [
    { title: 'Loose Black Breakfast Tea', material: 'black tea', image: '/images/comparables/tea/breakfast.webp', unitUsd: 18, quantity: 4, country: 'United Kingdom', marketplace: 'eBay' },
    { title: 'White Tea Silver Tips', material: 'white tea', image: '/images/comparables/tea/tips.webp', unitUsd: 31, quantity: 2, country: 'Japan', marketplace: 'eBay' },
    { title: 'Rolled Green Tea Pearls', material: 'green tea', image: '/images/comparables/tea/tea-pearls.webp', unitUsd: 24, quantity: 3, country: 'Canada', marketplace: 'eBay' },
  ],
  herbal: [
    { title: 'Botanical Neem Soap', material: 'neem', image: '/images/comparables/herbal/neem.webp', unitUsd: 14, quantity: 6, country: 'United States', marketplace: 'eBay' },
    { title: 'Aloe Balm in a Tin', material: 'aloe', image: '/images/comparables/herbal/balm.webp', unitUsd: 19, quantity: 3, country: 'Australia', marketplace: 'eBay' },
    { title: 'Ground Moringa Powder', material: 'moringa', image: '/images/comparables/herbal/moringa.webp', unitUsd: 22, quantity: 4, country: 'Germany', marketplace: 'eBay' },
  ],
  other: [
    { title: 'Oval Woven Reed Basket', material: 'reed', image: '/images/comparables/other/basket.webp', unitUsd: 28, quantity: 2, country: 'United Kingdom', marketplace: 'Etsy' },
    { title: 'Handbound Paper Notebook', material: 'paper', image: '/images/comparables/other/notebook.webp', unitUsd: 17, quantity: 5, country: 'France', marketplace: 'Etsy' },
    { title: 'Soy Candle in a Ceramic Cup', material: 'soy wax', image: '/images/comparables/other/candle.webp', unitUsd: 23, quantity: 3, country: 'Canada', marketplace: 'Etsy' },
  ],
};

const money = (value: number) => Math.round(value * 100) / 100;
const demoStatus = ['RECEIVED', 'SHIPPED', 'COMPLETED'] as const;

function stepData(status: (typeof demoStatus)[number], now: Date) {
  const doneThrough = status === 'RECEIVED' ? 0 : status === 'SHIPPED' ? 3 : orderSteps.length - 1;
  return orderSteps.map((step, index) => ({
    step,
    status: index <= doneThrough ? 'DONE' : index === doneThrough + 1 ? 'NOW' : 'NEXT',
    completedAt: index <= doneThrough ? now : null,
    actor: 'SYSTEM_DEMO',
  }));
}

export async function ensureDemoData(producerId: string) {
  const profile = await db.producerProfile.findUnique({ where: { userId: producerId }, include: { categories: true } });
  const category = profile?.categories[0]?.categoryId;
  const rows = category ? templates[category] : undefined;
  if (!profile || !category || !rows?.length) return;

  await db.$transaction(async (tx) => {
    const marker = await tx.notification.findUnique({ where: { eventKey: `demo:${producerId}:complete` } });
    if (marker) return;
    const now = new Date();
    for (const [index, item] of rows.entries()) {
      const product = await tx.product.create({ data: {
        producerId, title: item.title, categoryId: category, description: 'Demo Data — simulated product used for the CeylonBridge MVP walkthrough.',
        materials: item.material, originalPriceLKR: item.unitUsd * assumptions.rate, productionCostLKR: item.unitUsd * assumptions.rate * 0.45, status: 'demo',
      } });
      const analysis = await tx.priceAnalysis.create({ data: {
        productId: product.id, producerId, revision: 1, snapshot: { title: item.title, categoryId: category, photos: [{ url: item.image, path: item.image, mimeType: 'image/webp' }] },
        originalPriceLKR: item.unitUsd * assumptions.rate, productionCostLKR: item.unitUsd * assumptions.rate * 0.45,
        lowerPriceLKR: item.unitUsd * assumptions.rate, upperPriceLKR: item.unitUsd * assumptions.rate, recommendedPriceLKR: item.unitUsd * assumptions.rate,
        estimatedFeeLKR: 0, estimatedShippingLKR: 0, estimatedProfitLKR: 0, exchangeRate: assumptions.rate, feeRate: item.marketplace === 'eBay' ? assumptions.fees.eBay : assumptions.fees.Etsy,
        demand: 'mediumDemand', monthlySales: '4-8', recommendedMarketplace: item.marketplace, explanation: 'Demo Data', algorithmVersion: 'demo-v1',
      } });
      const draft = await tx.listingDraft.create({ data: { analysisId: analysis.id, title: item.title, description: 'Demo Data — this is not a published marketplace listing.', tags: item.material, marketplace: item.marketplace, language: profile.preferredLanguage, finalPriceLKR: item.unitUsd * assumptions.rate, step: 4 } });
      const listing = await tx.listing.create({ data: { draftId: draft.analysisId, producerName: profile.fullName, town: profile.villageTown, status: 'DEMO', approvedAt: now, publishedAt: now } });
      const status = demoStatus[index];
      const order = await tx.order.create({ data: {
        reference: `CB-DEMO-${producerId.slice(-6).toUpperCase()}-${index + 1}`,
        listingId: listing.id, producerId, productIdSnapshot: product.id, productTitleSnapshot: item.title, photoPathSnapshot: item.image,
        unitPriceSnapshot: item.unitUsd * assumptions.rate, quantity: item.quantity, totalValue: money(item.unitUsd * assumptions.rate * item.quantity), marketplace: item.marketplace,
        destinationCountry: item.country, orderDate: new Date(now.getTime() - (index + 1) * 86400000), shippingDeadline: new Date(now.getTime() + (6 - index) * 86400000), status, simulation: true,
        steps: { create: stepData(status, now) },
      } });
      const paymentValues = calculatePayment(order.unitPriceSnapshot, order.quantity, order.marketplace);
      const payment = await tx.payment.create({ data: { orderId: order.id, producerId, reference: `CB-PAY-DEMO-${producerId.slice(-6).toUpperCase()}-${index + 1}`, ...paymentValues, status: status === 'COMPLETED' ? 'SENT' : 'PENDING', sentAt: status === 'COMPLETED' ? now : null, simulation: true } });
      await tx.notification.create({ data: { producerId, orderId: order.id, eventType: 'DEMO_ORDER', eventKey: `demo:${producerId}:order:${index + 1}`, parameters: { label: 'demoData', reference: order.reference, title: item.title } } });
      await tx.notification.create({ data: { producerId, orderId: order.id, paymentId: payment.id, eventType: 'DEMO_PAYMENT', eventKey: `demo:${producerId}:payment:${index + 1}`, parameters: { label: 'demoData', reference: payment.reference, amount: payment.netPayout } } });
    }
    await tx.notification.create({ data: { producerId, eventType: 'DEMO_READY', eventKey: `demo:${producerId}:complete`, parameters: { label: 'demoData', category } } });
  });
}
