# Member 2 implementation

Home reuses the authenticated shell, notifications link, navigation, category IDs, voice fields and English, Sinhala and Tamil dictionaries. A producer can resume drafts, attach photos, compare prices, inspect costs and open the latest saved result. Each analysis also has a durable link at `/home?analysisId=<uuid>`.

## Storage and setup

Run `npm run db:setup` against the configured SQLite database, then `node seed/comparables.cjs`. The standard seed also runs this module. No reset is required. Back up SQLite and `product-uploads/` together.

Product belongs to User. ProductPhoto stores ordered metadata. PriceAnalysis references the product and producer through a composite key, records a snapshot and is unique per product revision. AnalysisMatch joins each selected ComparableListing with its score and explanation keys. The quota event and result commit in one transaction. The service checks the plan again during the guarded counter increment. The free plan allows ten new analyses per Colombo calendar month. Reopening or retrying the same revision is free. Changes to product fields or active photos create a new revision.

The sample seed keeps the original 108 IDs and adds 52 designs. Each of nine categories has at least five product types. All 160 records have `sample=true` and no source URL. The cards and previews use 86 locally generated WebP images. See [photography sources and prompts](COMPARABLE_IMAGES.md). Category illustrations in `public/samples/` provide fallbacks. The display title and short description are separate from the original matching text in `matchTitle`.

## HTTP interface

Use the existing session cookie and same-origin requests. JSON responses follow the existing ok/data or ok/error envelope except for successful image reads. Only the authenticated producer can access their records.

| Method and path | Input and behavior |
| --- | --- |
| POST /api/products | Send title, categoryId, description, materials, originalPriceLKR and productionCostLKR. Empty strings and null prices allow unfinished drafts. Supply a stable UUID in id for safe retries. |
| GET /api/products | Owned products, active photos and latest analysis ID, newest update first |
| GET /api/products/[id] | One owned product |
| PATCH /api/products/[id] | Partial draft fields, optional revision for conflict detection or status set to draft |
| POST /api/products/[id]/photos | Multipart field photo, one file per request |
| GET or DELETE /api/products/[id]/photos/[photoId] | Read private WebP or detach from active draft |
| POST /api/products/[id]/analyse | Return analysisId and updated usage for priced results. With no direct match return preview.matches, preview.exchangeRate, recommendedPriceLKR set to null and unchanged usage |
| GET /api/analyses/[id] | Saved result, snapshot and ranked matches with listing details |

Sharp checks decoded JPEG, PNG and WebP content, MIME, size up to 8 MiB and 40 million pixels. Orientation is corrected and output fits 1600 × 1600. Filenames derive from a UUID and content digest. Duplicate images are idempotent. Three active photos are allowed. Removed photos remain readable by the owner when referenced by a historical result.

The browser queues only product form fields, UUID and revision under a per-producer localStorage prefix. Home retries on mount and reconnect. A producer header guards against account switches between tabs. A stale edit returns a conflict. Reopen the saved product to reconcile it. Photos require connectivity.

## Sample algorithm v2

The category-specific dictionary in `src/lib/product-types.ts` maps normalized English, Sinhala and Tamil phrases to stable type IDs. The title takes priority over the description. Unrecognized types cannot match each other. The comparer filters by category and finite positive USD prices. It assigns 40 points to the product type, 25 to category, 20 to material, 10 to keyword coverage and 5 to size similarity. Missing optional signals are removed from the denominator. Scores are heuristics. The parser compares the first recognized g, kg, cm or mm measurement using the smaller/larger ratio.

Only direct matches with compatible sizes (ratio at least 0.5 when known) enter calculations. Prefer the closer size group (ratio at least 0.8 or unspecified) and same-material group when each has four or more examples. Take up to five, breaking score ties by ID. With fewer than four, label the estimate tentative and display broader category alternatives separately. These alternatives are capped at 25/100 and excluded from price, profit, demand and marketplace ranking. With no suitable direct match, including in Other, return an unpriced preview without an analysis ID or quota charge. There is no generic fallback price.

Saved v1 analyses retain their snapshots and display a warning. Rechecking the same previously charged revision stores a v2 result in a new revision without a second charge. The Member 3 contract remains unchanged for completed analyses.

- Interpolate sorted prices at index (n − 1) × percentile. Convert the 25th, 50th and 75th percentiles at LKR 330 per USD. The median stays within the interquartile range. Amounts round to cents.
- Profit equals the median selling price less production cost, marketplace fee and LKR 1,800 shipping. Example fees are 6.5% for Etsy and 13% for eBay. Negative results trigger a warning.
- Rank each marketplace by summed match scores plus four times profit margin and a one-point category preference for eBay on tea, spices and herbal products or Etsy elsewhere.
- Simulated demand equals min(1, count / 5) × (0.7 × mean score + 0.3 / (1 + interquartile range / median)). Below 0.35 gives low demand and 0–3 units per month. From 0.35 gives medium and 4–8. From 0.65 gives high and 9–15. No transaction data or trained model supports these estimates.

## Member 3 handoff

The proposed route is `/improvements/[productId]?analysisId=...`. Confirm this path with Member 3 before replacing the placeholder. The existing catch-all server page checks that both IDs agree. Reuse the shared contract in server code.

```ts
import type { AnalysedProduct } from '@/lib/product-contract'
import { getAnalysedProduct } from '@/lib/products'

const exact: AnalysedProduct = await getAnalysedProduct({ analysisId })
const latest: AnalysedProduct = await getAnalysedProduct({ productId })
```

Both calls resolve the current producer from the session. The returned product text, photo URLs, original amounts and recommendation belong to the saved revision. No client-supplied producer ID grants access. No improvement engine or marketplace publication is included.

## Verification

Use a dedicated seeded database and set BASE_URL to the running server. The product browser script uses the fictional English producer fixture. The API checks register fictional accounts and exercise the monthly limit. See [limitations](LIMITATIONS.md) for storage, offline, language and simulation boundaries.

| Local check | Outcome |
| --- | --- |
| npm run typecheck | Passed |
| npm test | 30 passed in three suites |
| npm run build | Passed with Turbopack for v2 |
| npm run build -- --webpack | Earlier v1 production build passed |
| npm run test:api and npm run smoke | Passed registration, login, profile, trial, access and language checks |
| node tests/product-api.mjs | Passed all categories, owner isolation, file validation, snapshots, concurrent retries, failed analyses and quota exhaustion |
| node tests/product-browser.mjs | Passed mobile Chromium offline save, reconnect, photo preview, loss warning, handoff, return, three-language layout, saree-only results, tentative prices, unpriced alternatives, all 86 photo URLs, missing-photo fallback, preview controls, refresh and desktop grid |
