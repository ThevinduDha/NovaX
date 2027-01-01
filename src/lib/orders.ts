import { z } from 'zod';
import { db } from './db';
import { requireAuth, requireRole } from './auth';
import { assumptions } from './market';

export const orderSteps = ['RECEIVED','PACKED','HANDED_OVER','SHIPPED','DELIVERED','PAID'] as const;
export const orderStatuses = ['RECEIVED','PACKED','HANDED_OVER','SHIPPED','DELIVERED','COMPLETED'] as const;
export const orderInputSchema = z.object({ listingId: z.string().uuid(), quantity: z.number().int().min(1).max(100), destinationCountry: z.string().trim().min(2).max(80) }).strict();
export const trackingSchema = z.object({ trackingNumber: z.string().trim().min(3).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9 .\-/]*$/) }).strict();

const money = (v: number) => Math.round(Math.max(0, v) * 100) / 100;
export function calculatePayment(unitPrice: number, quantity: number, marketplace: string) {
  const grossAmount = money(unitPrice * quantity);
  const rate = marketplace === 'eBay' ? assumptions.fees.eBay : assumptions.fees.Etsy;
  const marketplaceFee = money(grossAmount * rate);
  const shippingDeduction = money(assumptions.shipping * quantity);
  return { grossAmount, marketplaceFee, shippingDeduction, netPayout: money(grossAmount - marketplaceFee - shippingDeduction) };
}
function stepRows(status: string, now = new Date()) {
  const index = Math.max(0, orderSteps.indexOf(status as typeof orderSteps[number]));
  return orderSteps.map((step, i) => ({ step, status: i < index || (status === 'COMPLETED' && i <= index) ? 'DONE' : i === index ? 'NOW' : 'NEXT', completedAt: i < index || (status === 'COMPLETED' && i <= index) ? now : null }));
}
function view(row: any) {
  return { ...row, totalValueUSD: money(row.totalValue / assumptions.rate), unitPriceUSD: money(row.unitPriceSnapshot / assumptions.rate),
    orderDate: row.orderDate.toISOString(), shippingDeadline: row.shippingDeadline.toISOString(), createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
    steps: row.steps.map((s: any) => ({...s, completedAt: s.completedAt?.toISOString() ?? null})),
    payment: row.payment ? {...row.payment, grossAmountUSD: money(row.payment.grossAmount / assumptions.rate), marketplaceFeeUSD: money(row.payment.marketplaceFee / assumptions.rate), shippingDeductionUSD: money(row.payment.shippingDeduction / assumptions.rate), netPayoutUSD: money(row.payment.netPayout / assumptions.rate), createdAt: row.payment.createdAt.toISOString(), sentAt: row.payment.sentAt?.toISOString() ?? null} : null };
}
const orderInclude = { steps: { orderBy: { id: 'asc' } }, payment: true } as const;
async function notify(tx: any, producerId: string, eventType: string, eventKey: string, parameters: Record<string, unknown>, orderId?: string, paymentId?: string) {
  return tx.notification.upsert({ where: { eventKey }, update: {}, create: { producerId, eventType, eventKey, parameters, orderId, paymentId } });
}
async function nextReference(tx: any, kind: 'order'|'payment') {
  const count = kind === 'order' ? await tx.order.count() : await tx.payment.count();
  return `CB-${new Date().getUTCFullYear()}-${String(count + 1).padStart(4, '0')}`;
}
export async function listOrders(producerId: string) { return (await db.order.findMany({ where: { producerId }, include: orderInclude, orderBy: { orderDate: 'desc' } })).map(view); }
export async function getOrder(producerId: string, id: string) { const row = await db.order.findFirst({ where: { id, ...(producerId === '*' ? {} : {producerId}) }, include: orderInclude }); if (!row) throw Error('notFound'); return view(row); }
export async function paymentSummary(producerId: string) {
  const rows = await db.payment.findMany({ where: { producerId }, include: { order: { select: { reference: true, productTitleSnapshot: true } }, }, orderBy: { createdAt: 'desc' } });
  const totalEarned = money(rows.filter(x => x.status === 'SENT').reduce((s,x) => s+x.netPayout,0));
  const pending = money(rows.filter(x => x.status === 'PENDING').reduce((s,x) => s+x.netPayout,0));
  return { exchangeRate: assumptions.rate, totalEarned, totalEarnedUSD: money(totalEarned / assumptions.rate), pending, pendingUSD: money(pending / assumptions.rate), marketplaceFees: money(rows.reduce((s,x) => s+x.marketplaceFee,0)), marketplaceFeesUSD: money(rows.reduce((s,x) => s+x.marketplaceFee,0) / assumptions.rate), lastPayment: rows.find(x => x.status === 'SENT')?.netPayout ?? null, payments: rows.map(x => ({...x, grossAmountUSD: money(x.grossAmount / assumptions.rate), marketplaceFeeUSD: money(x.marketplaceFee / assumptions.rate), shippingDeductionUSD: money(x.shippingDeduction / assumptions.rate), netPayoutUSD: money(x.netPayout / assumptions.rate), createdAt:x.createdAt.toISOString(), sentAt:x.sentAt?.toISOString() ?? null})) };
}
export async function notifications(producerId: string) { return db.notification.findMany({ where: { producerId }, orderBy: { createdAt: 'desc' }, take: 100 }); }
export async function createSimulatedOrder(input: z.infer<typeof orderInputSchema>) {
  const reviewer = await requireRole('REVIEWER');
  const listing = await db.listing.findFirst({ where: { id: input.listingId, status: 'LIVE' }, include: { draft: { include: { analysis: { include: { product: { include: { photos: true } } } } } } } });
  if (!listing) throw Error('listingInvalid');
  const d = listing.draft, a = d.analysis, now = new Date(), deadline = new Date(now.getTime() + 7 * 86400000);
  const result = await db.$transaction(async tx => {
    const reference = await nextReference(tx, 'order');
    const order = await tx.order.create({ data: { reference, listingId: listing.id, producerId: a.producerId, productIdSnapshot: a.productId, productTitleSnapshot: d.title, photoPathSnapshot: ((a.snapshot as any).photos?.[0]?.url ?? null), unitPriceSnapshot: d.finalPriceLKR, quantity: input.quantity, totalValue: money(d.finalPriceLKR * input.quantity), marketplace: d.marketplace, destinationCountry: input.destinationCountry, orderDate: now, shippingDeadline: deadline, steps: { create: stepRows('RECEIVED', now).map(x => ({step:x.step,status:x.status,completedAt:x.completedAt,actor:reviewer.id})) } }, include: orderInclude });
    await notify(tx, a.producerId, 'NEW_ORDER', `order:${order.id}:new`, { reference, title: d.title }, order.id);
    return order;
  });
  return view(result);
}
async function transition(id: string, target: typeof orderSteps[number], actor: 'PRODUCER'|'REVIEWER') {
  const user = actor === 'PRODUCER' ? await requireRole('PRODUCER') : await requireRole('REVIEWER');
  const row = await db.order.findUnique({ where: { id }, include: orderInclude }); if (!row || (actor === 'PRODUCER' && row.producerId !== user.id)) throw Error('forbidden');
  const current = row.status === 'COMPLETED' ? 'PAID' : row.status;
  const expected = orderSteps[orderSteps.indexOf(current as any) + 1];
  if (expected !== target) throw Error('invalidTransition');
  const status = target === 'PAID' ? 'COMPLETED' : target;
  const now = new Date();
  const result = await db.$transaction(async tx => {
    const updated = await tx.order.update({ where: { id }, data: { status, steps: { update: { where: { orderId_step: { orderId: id, step: target } }, data: { status:'DONE', completedAt:now, actor:user.id } } } }, include: orderInclude });
    if (target === 'DELIVERED') { const calc = calculatePayment(row.unitPriceSnapshot,row.quantity,row.marketplace); const reference = await nextReference(tx,'payment'); const payment = await tx.payment.create({ data: { orderId:id,producerId:row.producerId,reference,...calc }, }); await notify(tx,row.producerId,'ORDER_DELIVERED',`order:${id}:delivered`,{reference:row.reference},id); return { updated, payment }; }
    if (target === 'PAID') { const payment = await tx.payment.update({ where:{orderId:id},data:{status:'SENT',sentAt:now} }); await notify(tx,row.producerId,'PAYMENT_SENT',`order:${id}:paid`,{reference:payment.reference,amount:payment.netPayout},id,payment.id); return {updated,payment}; }
    const event = target === 'HANDED_OVER' ? 'ORDER_HANDED_OVER' : target === 'SHIPPED' ? 'ORDER_SHIPPED' : 'ORDER_STATUS_CHANGED'; await notify(tx,row.producerId,event,`order:${id}:${target}`,{reference:row.reference,status},id); return {updated};
  });
  return view({ ...result.updated, payment: result.payment ?? row.payment });
}
export async function packOrder(id:string) { return transition(id,'PACKED','PRODUCER'); }
export async function handoverOrder(id:string) { return transition(id,'HANDED_OVER','PRODUCER'); }
export async function shipOrder(id:string) { return transition(id,'SHIPPED','REVIEWER'); }
export async function deliverOrder(id:string) { return transition(id,'DELIVERED','REVIEWER'); }
export async function sendPayment(id:string) { return transition(id,'PAID','REVIEWER'); }
export async function saveTracking(id:string, input:z.infer<typeof trackingSchema>) { const user=await requireRole('PRODUCER'); const row=await db.order.findFirst({where:{id,producerId:user.id}}); if(!row)throw Error('forbidden'); return view(await db.order.update({where:{id},data:{trackingNumber:input.trackingNumber},include:orderInclude})); }
export async function listEligibleListings() { await requireRole('REVIEWER'); return db.listing.findMany({where:{status:'LIVE'},include:{draft:{include:{analysis:true}}},orderBy:{publishedAt:'desc'}}).then(rows=>rows.map(x=>({id:x.id,title:x.draft.title,price:x.draft.finalPriceLKR,marketplace:x.draft.marketplace,producerId:x.draft.analysis.producerId}))); }
export async function markRead(producerId:string,id:string) { const row=await db.notification.findFirst({where:{id,producerId}}); if(!row)throw Error('notFound'); return db.notification.update({where:{id},data:{readAt:new Date()}}); }
export async function markAllRead(producerId:string) { return db.notification.updateMany({where:{producerId,readAt:null},data:{readAt:new Date()}}); }
