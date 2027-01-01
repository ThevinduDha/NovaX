// Base USD prices for a small piece or pack. Each design has three sizes.
const catalog = require('./catalog.json');
function presentation(categoryId, name, size) {
  const { photo, title, description } = catalog[name];
  const measurement =
    size.endsWith('cm') && parseFloat(size) >= 100
      ? parseFloat(size) / 100 + ' m'
      : size.replace(/(\d)([a-z])/, '$1 $2');
  return {
    title: title + ' – ' + measurement,
    matchTitle: name + ' · ' + size,
    description,
    imagePath: '/images/comparables/' + categoryId + '/' + photo + '.webp',
  };
}
const families = {
  batik: [
    'cm',
    'cotton scarf:15',
    'silk shawl:29',
    'cotton wall hanging:22',
    'linen table runner:19',
  ],
  crochet: [
    'cm',
    'cotton tote bag:21',
    'wool baby blanket:38',
    'acrylic toy bear:14',
    'cotton lace mat:12',
  ],
  wood: [
    'cm',
    'kaduru painted mask:28',
    'teak elephant carving:25',
    'mahogany bowl:21',
    'coconut wood spoon:10',
  ],
  pottery: [
    'cm',
    'clay vase:24',
    'terracotta planter:16',
    'stoneware bowl:20',
    'ceramic cup:14',
  ],
  jewellery: [
    'cm',
    'silver chain necklace:39',
    'brass bead bracelet:15',
    'copper pendant:18',
    'pearl necklace:32',
  ],
  spices: [
    'g',
    'cinnamon sticks:8',
    'black pepper seeds:6',
    'turmeric powder:5',
    'cardamom pods:13',
  ],
  tea: [
    'g',
    'black breakfast tea:7',
    'green loose tea:9',
    'white silver tips:23',
    'black ginger tea:8',
  ],
  herbal: [
    'g',
    'neem soap:7',
    'aloe balm:11',
    'moringa powder:9',
    'sandalwood soap:10',
  ],
  other: [
    'cm',
    'reed woven basket:17',
    'leather wallet:23',
    'paper notebook:10',
    'jute shopping bag:14',
  ],
};
const rows = [];
for (const [categoryId, [unit, ...designs]] of Object.entries(families)) {
  designs.forEach((design, i) => {
    const [name, price] = design.split(':');
    const sizes =
      unit === 'g'
        ? [50, 100, 200]
        : {
            batik: [90, 130, 180],
            crochet: [20, 30, 40],
            jewellery: [18, 40, 50],
            other: [12, 18, 25],
          }[categoryId] || [10, 15, 22];
    sizes.forEach((n, j) => {
      const size = n + unit;
      rows.push({
        id: 'sample-' + categoryId + i + j,
        categoryId,
        ...presentation(categoryId, name, size),
        marketplace: (i + j) % 2 ? 'eBay' : 'Etsy',
        priceUSD: Math.round(+price * [1, 1.45, 2.2][j] * 100) / 100,
        keywords: categoryId + ' ' + name,
        materials: name.split(' ')[0],
        size,
        sample: true,
      });
    });
  });
}
// Additional designs keep the original sample IDs intact for saved analyses.
// Each line specifies material, product name, size and illustrative USD price.
const designs = {
  batik: [
    'cotton batik saree|550cm|48',
    'cotton floral batik sari|550cm|54',
    'cotton indigo batik saree|560cm|58',
    'cotton handprinted batik saree|600cm|64',
    'cotton lotus batik sari|550cm|52',
    'silk batik saree|550cm|99',
    'silk peacock batik sari|560cm|120',
    'silk floral batik saree|550cm|112',
    'silk traditional batik saree|600cm|135',
    'cotton batik shirt|M|28',
    'linen batik shirt|L|35',
    'cotton batik dress|S|47',
    'silk batik dress|M|82',
    'cotton batik sarong|180cm|24',
    'cotton batik beach sarong|200cm|29',
    'silk batik scarf|110cm|21',
    'cotton batik wall hanging|80cm|28',
  ],
  crochet: [
    'cotton crochet shoulder bag|30cm|32',
    'jute crochet market bag|35cm|29',
    'cotton crochet bucket bag|25cm|27',
    'wool crochet beanie|54cm|19',
  ],
  wood: [
    'teak ceremonial mask|18cm|48',
    'kaduru devil mask|25cm|54',
    'teak elephant figurine|15cm|36',
    'ebony elephant statue|12cm|42',
    'teak jewellery box|18cm|33',
  ],
  pottery: [
    'clay glazed vase|18cm|32',
    'clay bud vase|12cm|21',
    'clay flower pot|15cm|18',
    'clay hanging planter|20cm|25',
    'ceramic dinner plate|24cm|20',
  ],
  jewellery: [
    'silver lotus earrings|3cm|24',
    'gold plated ring|18mm|34',
    'silver pearl necklace|45cm|57',
    'brass cuff bracelet|17cm|18',
  ],
  spices: [
    'cinnamon sticks Ceylon|100g|13',
    'cinnamon sticks premium|100g|16',
    'cinnamon quills|100g|14',
    'cinnamon powder|100g|9',
    'cloves whole|50g|8',
  ],
  tea: [
    'green tea loose leaf|100g|14',
    'green tea pearls|100g|16',
    'black tea broken pekoe|100g|11',
    'oolong tea|100g|19',
  ],
  herbal: [
    'coconut oil|100ml|12',
    'aloe gel|100ml|9',
    'turmeric soap|100g|8',
    'moringa powder organic|100g|13',
  ],
  other: [
    'soy candle|150g|14',
    'reed storage basket|25cm|24',
    'cane fruit basket|28cm|27',
    'leather travel wallet|12cm|32',
  ],
};
for (const [categoryId, items] of Object.entries(designs)) {
  items.forEach((entry, i) => {
    const [title, size, price] = entry.split('|');
    rows.push({
      id: 'design-' + categoryId + '-' + title.replaceAll(' ', '-'),
      categoryId,
      ...presentation(categoryId, title, size),
      marketplace: i % 2 ? 'eBay' : 'Etsy',
      priceUSD: Number(price),
      keywords: title,
      materials: title.split(' ')[0],
      size,
      sample: true,
    });
  });
}

module.exports = async (db) =>
  db.$transaction(
    rows.map((row) =>
      db.comparableListing.upsert({
        where: { id: row.id },
        create: row,
        update: row,
      }),
    ),
  );
module.exports.rows = rows;
if (require.main === module) {
  const fs = require('node:fs');
  if (typeof process.loadEnvFile === 'function' && fs.existsSync('.env'))
    process.loadEnvFile('.env');
  if (!process.env.DATABASE_URL)
    throw new Error('DATABASE_URL is required before initializing Prisma');
  const db = new (require('@prisma/client').PrismaClient)();
  module.exports(db).finally(() => db.$disconnect());
}
