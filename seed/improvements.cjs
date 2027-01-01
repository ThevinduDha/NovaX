// Shared keys have a single translated explanation. Each category gets its own IDs.
const groups = {
  batik: ['measure', 'pattern', 'texture', 'care', 'wrap', 'story'],
  crochet: ['measure', 'yarn', 'scale', 'care', 'wrap', 'story'],
  wood: ['measure', 'timber', 'grain', 'care', 'protect', 'story'],
  pottery: ['measure', 'glaze', 'scale', 'care', 'protect', 'story'],
  jewellery: ['fit', 'metal', 'texture', 'care', 'wrap', 'story'],
  spices: ['weight', 'origin', 'storage', 'pack', 'texture', 'story'],
  tea: ['weight', 'leaf', 'brew', 'storage', 'pack', 'story'],
  herbal: ['ingredients', 'quantity', 'pack', 'storage', 'texture', 'story'],
  other: ['measure', 'composition', 'scale', 'usage', 'wrap', 'story'],
};
const variants = {
  batik: { saree: { 0: 'sareeLength' }, shirt: { 0: 'shirtFit' } },
  crochet: { bag: { 0: 'bagSize', 3: 'strap' } },
  wood: { mask: { 3: 'mount' }, figurine: { 3: 'base' } },
  pottery: { vase: { 0: 'neck' }, flowerPot: { 3: 'drainage' } },
  jewellery: { ring: { 0: 'ringSize' } },
  spices: { cinnamonSticks: { 4: 'quill' } },
  tea: { greenTea: { 2: 'greenBrew' } },
  herbal: { soap: { 1: 'barWeight' } },
  other: { basket: { 0: 'basketSize' } },
};
const estimates = [
  [0, 150],
  [0, 180],
  [60, 250],
  [0, 120],
  [180, 400],
  [0, 100],
];
const rules = [];
for (const [categoryId, keys] of Object.entries(groups)) {
  function add(key, index, productType = null) {
    const [costLKR, upliftLKR] = estimates[index];
    rules.push({
      id: [categoryId, productType || 'all', key].join('.'),
      categoryId,
      productType,
      titleKey: 'tip.' + key,
      explanationKey: 'why.' + key,
      costLKR,
      upliftLKR,
      premium: index >= 3,
      displayOrder: index + 1,
    });
  }
  keys.forEach((key, i) => add(key, i));
  for (const [type, changes] of Object.entries(variants[categoryId])) {
    for (const [i, key] of Object.entries(changes)) add(key, Number(i), type);
  }
}
module.exports = async (db) =>
  db.$transaction(
    rules.map((data) =>
      db.improvementRule.upsert({
        where: { id: data.id },
        create: data,
        update: data,
      }),
    ),
  );
module.exports.rules = rules;
if (require.main === module) {
  const fs = require('node:fs');
  if (typeof process.loadEnvFile === 'function' && fs.existsSync('.env'))
    process.loadEnvFile('.env');
  if (!process.env.DATABASE_URL)
    throw new Error('DATABASE_URL is required before initializing Prisma');
  const db = new (require('@prisma/client').PrismaClient)();
  module.exports(db).finally(() => db.$disconnect());
}
