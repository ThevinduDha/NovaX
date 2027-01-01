import { randomUUID, createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { z } from 'zod';
import type { ProductPhoto } from '@prisma/client';
import { db } from './db';
import { requireRole } from './auth';
import {
  canAnalyseProduct,
  consumeInTransaction,
  getMonthlyUsage,
} from './usage';
import { analyse, algorithmVersion } from './market';
import { draft, complete, type AnalysedProduct } from './product-contract';

const uuid = z.string().uuid();
const root = path.join(process.cwd(), 'product-uploads');
const include = {
  photos: { where: { removed: false }, orderBy: { displayOrder: 'asc' } },
  analyses: {
    select: { id: true, revision: true },
    orderBy: { revision: 'desc' },
    take: 1,
  },
} as const;
export function photo({ id, productId, mimeType, displayOrder }: ProductPhoto) {
  return {
    id,
    url: '/api/products/' + productId + '/photos/' + id,
    mimeType,
    displayOrder,
  };
}
function present<T extends { photos: ProductPhoto[] }>(p: T) {
  return { ...p, photos: p.photos.map(photo) };
}
function found<T>(v: T | null) {
  if (!v) throw Error('notFound');
  return v;
}
// Always scope both lookup forms to the authenticated producer. Use the saved revision.
export async function getAnalysedProduct(
  key: { productId: string } | { analysisId: string },
): Promise<AnalysedProduct> {
  const { id: producerId } = await requireRole('PRODUCER');
  const a = found(
    await db.priceAnalysis.findFirst({
      where: {
        producerId,
        ...('productId' in key
          ? { productId: uuid.parse(key.productId) }
          : { id: uuid.parse(key.analysisId) }),
      },
      orderBy: { revision: 'desc' },
    }),
  );
  const { snapshot, id, ...values } = a;
  return {
    ...values,
    ...complete.parse(snapshot),
    analysisId: id,
    photos: (snapshot as unknown as AnalysedProduct).photos,
  };
}
async function processPhoto(req: Request) {
  const max = 8 * 1024 * 1024;
  if (Number(req.headers.get('content-length')) > max + 16384)
    throw Error('badPhoto');
  try {
    const data = await req.formData(),
      files = data.getAll('photo'),
      file = files[0];
    if (files.length !== 1 || !(file instanceof File) || file.size > max)
      throw Error();
    const image = sharp(await file.arrayBuffer(), {
      limitInputPixels: 40000000,
      failOn: 'warning',
    });
    const meta = await image.metadata();
    if (
      !['jpeg', 'webp', 'png'].includes(meta.format) ||
      file.type !== 'image/' + meta.format ||
      (meta.pages ?? 1) > 1
    )
      throw Error();
    return await image
      .rotate()
      .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw Error('badPhoto');
  }
}
export async function products(
  req: Request,
  action: string,
  producerId: string,
) {
  const [resource, id, op, pid, ...extra] = action.split('/'),
    method = req.method;
  if (extra.length) throw Error('notFound');
  if (resource === 'analyses' && method === 'GET' && !op) {
    return found(
      await db.priceAnalysis.findFirst({
        where: { id: uuid.parse(id), producerId },
        include: {
          matches: {
            include: { listing: true },
            orderBy: [{ score: 'desc' }, { listingId: 'asc' }],
          },
        },
      }),
    );
  }
  if (resource !== 'products') throw Error('notFound');
  if (!id) {
    if (method === 'GET')
      return (
        await db.product.findMany({
          where: { producerId },
          include,
          orderBy: { updatedAt: 'desc' },
        })
      ).map(present);
    if (method !== 'POST') throw Error('notFound');
    const input = draft.extend({ id: uuid.optional() }).parse(await req.json());
    const productId = input.id ?? randomUUID();
    const created = await db.product.upsert({
      where: { id_producerId: { id: productId, producerId } },
      create: { ...input, id: productId, producerId },
      update: {},
      include,
    });
    return present(created);
  }
  const where = { id: uuid.parse(id), producerId };
  const p = present(found(await db.product.findFirst({ where, include })));
  if (!op && method === 'GET') return p;
  if (!op && method === 'PATCH') {
    const input = draft
      .partial()
      .extend({
        status: z.literal('draft').optional(),
        revision: z.number().int().positive().optional(),
      })
      .parse(await req.json());
    const { revision, status, ...fields } = input;
    const current = draft.parse(p);
    if (
      Object.entries(fields).every(
        ([k, v]) => current[k as keyof typeof current] === v,
      )
    )
      return status && status !== p.status
        ? present(await db.product.update({ where, data: { status }, include }))
        : p;
    return present(
      await db.product.update({
        where: { ...where, revision: revision ?? p.revision },
        data: { ...fields, status: 'draft', revision: { increment: 1 } },
        include,
      }),
    );
  }
  if (op === 'photos') {
    if (pid) {
      const filter = { id: uuid.parse(pid), productId: id };
      if (method === 'GET') {
        const file = found(await db.productPhoto.findFirst({ where: filter }));
        if (file.removed) {
          const history = await db.priceAnalysis.findMany({
            where: { productId: id, producerId },
            select: { snapshot: true },
          });
          if (
            !history.some((a) =>
              (a.snapshot as unknown as AnalysedProduct).photos.some(
                (row) => row.id === file.id,
              ),
            )
          )
            throw Error('notFound');
        }
        return new Response(
          new Uint8Array(await readFile(path.join(root, file.storagePath))),
          {
            headers: {
              'Content-Type': file.mimeType,
              'Cache-Control': 'private, no-store',
            },
          },
        );
      }
      if (method === 'DELETE') {
        await db.$transaction(async (tx) => {
          const changed = await tx.productPhoto.updateMany({
            where: { ...filter, removed: false },
            data: { removed: true },
          });
          if (changed.count)
            await tx.product.update({
              where,
              data: { revision: { increment: 1 }, status: 'draft' },
            });
        });
        return {};
      }
    } else if (method === 'POST') {
      const bytes = await processPhoto(req);
      const storagePath =
        id + '-' + createHash('sha256').update(bytes).digest('hex') + '.webp';
      await mkdir(root, { recursive: true });
      return db.$transaction(async (tx) => {
        const all = await tx.productPhoto.findMany({
          where: { productId: id },
        });
        const prior = all.find((row) => row.storagePath === storagePath);
        if (prior && !prior.removed) return photo(prior);
        if (all.filter((row) => !row.removed).length >= 3)
          throw Error('badPhoto');
        await writeFile(path.join(root, storagePath), bytes);
        await tx.product.update({
          where,
          data: { revision: { increment: 1 }, status: 'draft' },
        });
        return photo(
          await tx.productPhoto.upsert({
            where: { storagePath },
            create: {
              storagePath,
              productId: id,
              displayOrder: all.length,
              mimeType: 'image/webp',
            },
            update: { removed: false },
          }),
        );
      });
    }
  }
  if (op === 'analyse' && !pid && method === 'POST') {
    const revision = p.revision;
    const existing = await db.priceAnalysis.findUnique({
      where: { productId_revision: { productId: id, revision } },
    });
    if (!existing && !(await canAnalyseProduct(producerId)))
      throw Error('quotaExceeded');
    const result =
      (existing?.algorithmVersion === algorithmVersion ? existing : null) ??
      (await db.$transaction(async (tx) => {
        const current = found(
          await tx.product.findFirst({ where: { ...where, revision } }),
        );
        const prior = await tx.priceAnalysis.findUnique({
          where: { productId_revision: { productId: id, revision } },
        });
        if (prior?.algorithmVersion === algorithmVersion) return prior;
        const details = complete.parse(current);
        const rows = await tx.comparableListing.findMany({
          where: { categoryId: details.categoryId },
        });
        const estimate = analyse(details, rows);
        if (estimate.recommendedPriceLKR === null) return estimate;
        // Preserve the previous snapshot when upgrading an already paid revision.
        const nextRevision = prior ? revision + 1 : revision;
        const analysis = await tx.priceAnalysis.create({
          data: {
            ...estimate,
            producerId,
            productId: id,
            revision: nextRevision,
            originalPriceLKR: details.originalPriceLKR,
            productionCostLKR: details.productionCostLKR,
            snapshot: { ...details, photos: p.photos },
          },
        });
        if (!prior) await consumeInTransaction(tx, producerId, analysis.id);
        await tx.product.update({
          where: { ...where, revision },
          data: { status: 'analysed', revision: nextRevision },
        });
        return analysis;
      }));
    const usage = await getMonthlyUsage(producerId);
    if ('preview' in result) return { ...result, usage };
    return { analysisId: result.id, usage };
  }
  throw Error('notFound');
}
