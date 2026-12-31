import assert from 'node:assert/strict';
import sharp from 'sharp';
const base = (process.env.BASE_URL || 'http://127.0.0.1:3000') + '/api/';
let cookie = '';
async function call(path, method = 'GET', data, status = 200) {
  const res = await fetch(base + path, {
    method,
    headers: { cookie, origin: new URL(base).origin },
    body: data instanceof FormData ? data : JSON.stringify(data),
  });
  cookie = res.headers.get('set-cookie')?.split(';')[0] ?? cookie;
  const json = await res.json();
  assert.equal(res.status, status, path + JSON.stringify(json));
  return json.data;
}
async function register() {
  const n = Date.now().toString().slice(-7);
  const contact = {
    email: 'market' + n + '@demo.example',
    phone: '77' + n,
    password: 'TestDemo!26',
    confirmPassword: 'TestDemo!26',
  };
  const profile = {
    fullName: 'Market Producer',
    producerType: 'home',
    villageTown: 'Kandy',
    postalCode: '20000',
    provinceId: 'central',
    districtId: 'kandy',
    dispatchAddress: 'Fictional Lane',
    experience: 1,
    preferredLanguage: 'en',
    categories: ['batik'],
  };
  await call('auth/register', 'POST', {
    profile,
    contact,
    payout: {},
    consent: true,
  });
}
await call('products', 'GET', undefined, 401);
await register();
const data = {
  id: crypto.randomUUID(),
  title: 'Tea',
  categoryId: 'tea',
  description: 'green loose tea',
  materials: 'green',
  originalPriceLKR: 2500,
  productionCostLKR: 2000,
};
await call('products', 'POST', { ...data, originalPriceLKR: -2 }, 400);
const route = 'products/' + data.id;
for (let i = 0; i < 2; i++)
  assert.equal((await call('products', 'POST', data)).id, data.id);
assert.equal((await call('products')).length, 1);
async function upload(red, status = 200) {
  const body = new FormData();
  const bytes = red
    ? await sharp({
        create: {
          width: 20,
          height: 10,
          channels: 3,
          background: { r: red, g: 30, b: 30 },
        },
      })
        .png()
        .toBuffer()
    : 'fake';
  body.append(
    'photo',
    new Blob([bytes], { type: 'image/png' }),
    '../../example.png',
  );
  return call(route + '/photos', 'POST', body, status);
}
await upload(0, 400);
const photo = await upload(10);
assert.equal((await upload(10)).id, photo.id);
await upload(20);
await upload(30);
await upload(40, 400);
assert.equal(
  (await fetch(new URL(photo.url, base), { headers: { cookie } })).headers.get(
    'content-type',
  ),
  'image/webp',
);
await call(route + '/photos/' + photo.id, 'DELETE');
assert.equal((await call(route)).photos.length, 2);
await call(route + '/photos/' + photo.id, 'GET', undefined, 404);
await call(route, 'PATCH', { description: '' });
await call(route + '/analyse', 'POST', undefined, 400);
assert.equal((await call('usage')).remaining, 10);
await call(route, 'PATCH', { description: data.description });
const [first, retry] = await Promise.all([
  call(route + '/analyse', 'POST'),
  call(route + '/analyse', 'POST'),
]);
assert.equal(first.analysisId, retry.analysisId);
assert.equal(
  (await call(route + '/analyse', 'POST')).analysisId,
  first.analysisId,
);
assert.equal(first.usage.remaining, 9);
await call(route, 'PATCH', {
  title: 'cotton mystery',
  categoryId: 'batik',
  materials: 'cotton',
});
const preview = await call(route + '/analyse', 'POST');
assert.equal(preview.recommendedPriceLKR, null);
assert.equal(preview.usage.remaining, 9);
assert.ok(preview.preview.matches.every((m) => m.score <= 0.25));
for (const [categoryId, title] of Object.entries({
  batik: 'Cotton Batik Saree',
  crochet: 'Crochet bag',
  wood: 'Wooden mask',
  pottery: 'Clay vase',
  jewellery: 'Silver necklace',
  spices: 'Cinnamon sticks 100g',
  herbal: 'Neem soap',
  other: 'Reed basket',
  tea: 'Green tea',
})) {
  await call(route, 'PATCH', { categoryId, title });
  const result = await call(route + '/analyse', 'POST');
  const saved = await call('analyses/' + result.analysisId);
  assert.equal(saved.algorithmVersion, 'sample-v2');
  assert.ok(saved.matches[0].reasons.startsWith('sameType'));
  if (categoryId === 'batik') {
    assert.equal(saved.recommendedPriceLKR, 54 * 330);
    assert.ok(saved.matches.every((m) => /saree|sari/i.test(m.listing.title)));
  }
}
assert.equal((await call('usage')).remaining, 0);
await call(route + '/analyse', 'POST');
await call(route, 'PATCH', { title: 'Updated' });
await call(route + '/analyse', 'POST', undefined, 400);
const analysis = 'analyses/' + first.analysisId;
assert.equal((await call(analysis)).snapshot.title, 'Tea');
await register();
for (const path of [route, analysis, route + '/photos/' + photo.id])
  await call(path, 'GET', undefined, 404);
await call(route, 'PATCH', { title: 'Forbidden' }, 404);
await call(route + '/analyse', 'POST', undefined, 404);
console.log(
  'PASS product API, ownership, images, snapshots, allowance and retries',
);
