import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { requireRole } from './auth';
import { getAnalysedProduct, photo } from './products';
import { getCurrentPlan } from './usage';
import { languages } from './contracts';
import type { Photo } from './product-contract';
import {
  calculate,
  editSchema,
  generateCopy,
  priceSchema,
  rulesFor,
  selectedRules,
  type PublishedListing,
  type Workspace,
  type Dashboard,
} from './listing-contract';

const uuid = z.string().uuid();
const include = { draft: { include: { analysis: true } } } as const;
type Row = Prisma.ListingGetPayload<{ include: typeof include }>;
function published(row: Row): PublishedListing {
  const d = row.draft,
    a = d.analysis;
  const { photos } = a.snapshot as unknown as { photos: Photo[] };
  return {
    listingId: row.id,
    productId: a.productId,
    analysisId: a.id,
    producerId: a.producerId,
    title: d.title,
    description: d.description,
    tags: d.tags,
    language: d.language,
    marketplace: d.marketplace,
    finalPriceLKR: d.finalPriceLKR,
    currency: 'LKR',
    exchangeRate: a.exchangeRate,
    photos,
    photo: photos[0] ?? null,
    categoryId: (a.snapshot as { categoryId: string }).categoryId,
    producerName: row.producerName,
    town: row.town,
    status: 'LIVE',
    approvedAt: row.approvedAt.toISOString(),
    publishedAt: row.publishedAt.toISOString(),
  };
}

// Member 4: eligibility and ownership are resolved from the session, never a client producer ID.
export async function getPublishedListing(listingId: string, market?: string) {
  const { id: producerId } = await requireRole('PRODUCER');
  const row = await db.listing.findFirst({
    where: {
      id: uuid.parse(listingId),
      status: 'LIVE',
      draft: { analysis: { producerId } },
    },
    include,
  });
  if (
    !row ||
    (market !== undefined && market !== row.draft.marketplace.toLowerCase())
  )
    throw Error('notFound');
  return published(row);
}
export async function getPublishedListings(): Promise<PublishedListing[]> {
  const { id: producerId } = await requireRole('PRODUCER');
  return (
    await db.listing.findMany({
      where: { status: 'LIVE', draft: { analysis: { producerId } } },
      include,
      orderBy: { publishedAt: 'desc' },
    })
  ).map(published);
}
async function dashboard(producerId: string): Promise<Dashboard> {
  const listed = await getPublishedListings();
  const orderRows = await db.order.findMany({ where: { producerId }, select: { listingId: true, quantity: true, status: true, payment: { select: { status: true, netPayout: true } } } });
  const stats = new Map<string, { soldCount:number; totalEarned:number; pendingEarnings:number }>();
  for (const row of orderRows) {
    const current = stats.get(row.listingId) ?? { soldCount: 0, totalEarned: 0, pendingEarnings: 0 };
    if (['DELIVERED','COMPLETED'].includes(row.status)) current.soldCount += row.quantity;
    if (row.payment?.status === 'SENT') current.totalEarned += row.payment.netPayout;
    if (row.payment?.status === 'PENDING') current.pendingEarnings += row.payment.netPayout;
    stats.set(row.listingId, current);
  }
  for (const row of listed) Object.assign(row, stats.get(row.listingId) ?? { soldCount: 0, totalEarned: 0, pendingEarnings: 0 });
  const rows = await db.priceAnalysis.findMany({
    where: { producerId },
    include: {
      product: { select: { revision: true } },
      listingDraft: { include: { listing: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  const seen = new Set<string>();
  const drafts = await db.product.findMany({
    where: { producerId, status: 'draft', analyses: { none: {} } },
    select: {
      id: true,
      title: true,
      updatedAt: true,
      photos: {
        where: { removed: false },
        orderBy: { displayOrder: 'asc' },
        take: 1,
      },
    },
  });
  const saved: Dashboard['saved'] = drafts.map((p) => ({
    productId: p.id,
    analysisId: null,
    title: p.title,
    photo: p.photos[0] ? photo(p.photos[0]) : null,
    step: 1,
    updatedAt: p.updatedAt.toISOString(),
    stale: false,
  }));
  for (const a of rows) {
    const d = a.listingDraft;
    if (!d && seen.has(a.productId)) continue;
    seen.add(a.productId);
    if (d?.listing) continue;
    const snapshot = a.snapshot as unknown as {
      title: string;
      photos: Photo[];
    };
    saved.push({
      analysisId: a.id,
      productId: a.productId,
      title: d?.title || snapshot.title,
      photo: snapshot.photos[0] ?? null,
      step: d?.step ?? 2,
      updatedAt: (d?.updatedAt ?? a.createdAt).toISOString(),
      stale: a.revision !== a.product.revision,
    });
  }
  return {
    listed,
    saved: saved.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  };
}
const open = z.object({ productId: uuid, analysisId: uuid }).strict();
const approval = z
  .object({ approve: z.literal(true), version: z.number().int().positive() })
  .strict();
const draftInclude = { accepted: true, listing: true } as const;
export async function listingApi(req: Request, path: string) {
  const user = await requireRole('PRODUCER');
  const [resource, id, op, ...extra] = path.split('/');
  const method = req.method;
  if (extra.length) throw Error('notFound');
  if (resource === 'listings' && method === 'GET' && !op)
    return id ? getPublishedListing(id) : dashboard(user.id);
  if (resource === 'm' && method === 'GET' && id && op)
    return getPublishedListing(op, id);
  if (resource !== 'listing-drafts') throw Error('notFound');
  const creating = !id && method === 'POST';
  if (
    !creating &&
    !(
      id &&
      ((!op && ['GET', 'PATCH'].includes(method)) ||
        (method === 'POST' && ['generate', 'publish'].includes(op)))
    )
  )
    throw Error('notFound');
  const input = creating ? open.parse(await req.json()) : null;
  const analysisId = uuid.parse(input?.analysisId ?? id);
  const product = await getAnalysedProduct({ analysisId });
  if (
    (input && input.productId !== product.productId) ||
    product.producerId !== user.id
  )
    throw Error('notFound');
  const maker = {
    name: user.profile!.fullName,
    town: user.profile!.villageTown,
  };
  const plan = await getCurrentPlan(user.id);
  const canGenerate = plan === 'premium';
  const payload = method === 'GET' || creating ? null : await req.json();
  const approve = op === 'publish' ? approval.parse(payload) : null;
  const edit =
    !creating && (method === 'PATCH' || op === 'generate')
      ? editSchema.parse(payload)
      : null;
  return db.$transaction(async (tx) => {
    const a = await tx.priceAnalysis.findFirstOrThrow({
      where: { id: analysisId, producerId: user.id },
      include: {
        product: { select: { revision: true } },
        listingDraft: { include: draftInclude },
      },
    });
    let d = a.listingDraft;
    if (d?.listing) {
      if (approve || creating || method === 'GET')
        return { listingId: d.listing.id };
      throw Error('publishedAlready');
    }
    if (a.revision !== a.product.revision) throw Error('analysisChanged');
    const rules = rulesFor(
      product,
      await tx.improvementRule.findMany({
        where: { categoryId: product.categoryId },
      }),
      plan,
    );
    if (!rules.length) throw Error('rulesMissing');
    if (!d) {
      if (!creating) throw Error('notFound');
      d = await tx.listingDraft.create({
        data: {
          analysisId,
          title: product.title,
          description: product.description,
          tags: product.materials,
          finalPriceLKR: product.recommendedPriceLKR,
          marketplace: product.recommendedMarketplace,
          language: z.enum(languages).parse(user.profile!.preferredLanguage),
        },
        include: draftInclude,
      });
    }
    if (approve) {
      if (d.version !== approve.version) throw Error('stale');
      if (
        d.step !== 4 ||
        !d.title.trim() ||
        !d.description.trim() ||
        !d.tags.split(',').some((s) => s.trim())
      )
        throw Error('listingInvalid');
      priceSchema.parse(d.finalPriceLKR);
      selectedRules(rules, d.accepted);
      const now = new Date();
      const listing = await tx.listing.create({
        data: {
          draftId: analysisId,
          producerName: maker.name,
          town: maker.town,
          approvedAt: now,
          publishedAt: now,
        },
      });
      return { listingId: listing.id };
    }
    if (edit) {
      if (edit.version !== d.version) throw Error('stale');
      if (op === 'generate' && !canGenerate) throw Error('forbidden');
      const chosen = selectedRules(rules, edit.accepted);
      const { accepted, version, ...fields } = edit;
      const { price } = calculate(product, edit, rules);
      const copy =
        op === 'generate'
          ? generateCopy(product, maker, edit.language, chosen)
          : {};
      d = await tx.listingDraft.update({
        where: { analysisId, version },
        data: {
          ...fields,
          ...copy,
          finalPriceLKR: priceSchema.parse(price),
          version: { increment: 1 },
          generationMode: op === 'generate' ? 'mock' : d.generationMode,
          accepted: {
            deleteMany: {},
            create: chosen.map(({ id, detail, costLKR, upliftLKR }) => ({
              ruleId: id,
              detail,
              costLKR,
              upliftLKR,
            })),
          },
        },
        include: draftInclude,
      });
    }
    const {
      version,
      step,
      priceMode,
      finalPriceLKR,
      title,
      description,
      tags,
      language,
      marketplace,
    } = d;
    const accepted = d.accepted
      .filter((r) => rules.some((rule) => !rule.locked && rule.id === r.ruleId))
      .map(({ ruleId, detail }) => ({ ruleId, detail }));
    const form = editSchema.parse({
      version,
      step,
      priceMode,
      finalPriceLKR,
      title,
      description,
      tags,
      language,
      marketplace,
      accepted,
    });
    return {
      product,
      form,
      rules: rules.map((r) =>
        r.locked ? { ...r, explanationKey: 'locked' } : r,
      ),
      maker,
      canGenerate,
      generationMode: d.generationMode,
      listingId: null,
    } satisfies Workspace;
  });
}
