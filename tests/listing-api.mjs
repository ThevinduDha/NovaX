import assert from 'node:assert/strict';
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
    email: 'listing' + n + '@demo.example',
    phone: '77' + n,
    password: 'TestDemo!26',
    confirmPassword: 'TestDemo!26',
  };
  const profile = {
    fullName: 'Listing Producer',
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
await call('listings', 'GET', undefined, 401);
await register();
const owner = cookie;
const product = {
  title: 'Cotton Batik Saree',
  categoryId: 'batik',
  description: 'Blue floral border',
  materials: 'Cotton',
  originalPriceLKR: 12000,
  productionCostLKR: 5000,
};
const { id: productId } = await call('products', 'POST', product);
const analyse = () => call('products/' + productId + '/analyse', 'POST');
const { analysisId } = await analyse();
const path = 'listing-drafts/' + analysisId;
const open = () => call('listing-drafts', 'POST', { productId, analysisId });
assert.equal((await call('listings')).saved[0].step, 2);
await call(
  'listing-drafts',
  'POST',
  { productId: crypto.randomUUID(), analysisId },
  404,
);
const { form, rules, product: p } = await open();
assert.equal(p.title, product.title);
assert.equal(p.productId, productId);
assert.equal(p.recommendedPriceLKR, 17820);
assert.equal(rules[0].titleKey, 'tip.sareeLength');
assert.equal(rules.filter((r) => !r.locked).length, 3);
await call(path, 'PATCH', { ...form, status: 'LIVE' }, 400);
await call(path, 'PATCH', { ...form, finalPriceLKR: 0 }, 400);
await call(
  path,
  'PATCH',
  { ...form, accepted: [{ ruleId: rules[5].id, detail: '' }] },
  403,
);
await call(path + '/generate', 'POST', form, 403);
await call(path + '/publish', 'POST', { approve: true, version: 1 }, 400);
const review = (
  await call(path, 'PATCH', {
    ...form,
    step: 4,
    title: 'Reviewed saree',
    accepted: [{ ruleId: rules[0].id, detail: '550 cm' }],
  })
).form;
assert.equal(review.finalPriceLKR, 17970);
assert.deepEqual((await open()).form, review);
await call(path, 'PATCH', form, 409);
const approval = { approve: true, version: review.version };
await call(path + '/publish', 'POST', { ...approval, approve: false }, 400);
await call(path + '/publish', 'POST', { version: review.version }, 400);
await call('m/etsy/' + analysisId, 'GET', undefined, 404);
await register();
const other = cookie;
await call(path, 'GET', undefined, 404);
await call(path + '/publish', 'POST', approval, 404);
cookie = owner;
const publish = () => call(path + '/publish', 'POST', approval);
const [first, second] = await Promise.all([publish(), publish()]);
assert.equal(first.listingId, second.listingId);
assert.equal((await publish()).listingId, first.listingId);
const listing = await call('listings/' + first.listingId);
assert.equal(listing.title, 'Reviewed saree');
assert.equal(listing.producerId, p.producerId);
assert.equal(listing.currency, 'LKR');
assert.equal(listing.status, 'LIVE');
assert.ok(listing.approvedAt && listing.publishedAt);
assert.equal(listing.finalPriceLKR, 17970);
assert.deepEqual((await call('listings')).listed, [listing]);
assert.equal((await call('listings')).saved.length, 0);
assert.deepEqual(
  await call('m/' + listing.marketplace.toLowerCase() + '/' + first.listingId),
  listing,
);
await call(
  'm/' +
    (listing.marketplace === 'Etsy' ? 'ebay' : 'etsy') +
    '/' +
    first.listingId,
  'GET',
  undefined,
  404,
);
await call(path, 'PATCH', review, 409);
assert.equal((await call('usage')).remaining, 9);
cookie = other;
await call('listings/' + first.listingId, 'GET', undefined, 404);
cookie = owner;
await call('plans/trial', 'POST', { planId: 'premium' });
await call('products/' + productId, 'PATCH', {
  title: 'Silk Batik Saree',
  materials: 'silk',
});
const next = await analyse();
const nextPath = 'listing-drafts/' + next.analysisId;
let current = await call('listing-drafts', 'POST', {
  productId,
  analysisId: next.analysisId,
});
for (const language of ['en', 'si', 'ta']) {
  current = await call(nextPath + '/generate', 'POST', {
    ...current.form,
    step: 4,
    language,
    accepted: [{ ruleId: rules[5].id, detail: 'Made by our family' }],
  });
  assert.equal(current.generationMode, 'mock');
  assert.ok(current.form.description.includes('Made by our family'));
}
await call('products/' + productId, 'PATCH', { description: 'Changed' });
await call(nextPath, 'GET', undefined, 409);
await call(
  nextPath + '/publish',
  'POST',
  { approve: true, version: current.form.version },
  409,
);
assert.equal(
  (await call('listings/' + first.listingId)).title,
  'Reviewed saree',
);
assert.equal((await call('usage')).remaining, 73);
console.log(
  'PASS owned snapshots, free and Premium rules, mock languages, stale drafts, approval, concurrent publication and Member 4 eligibility',
);
