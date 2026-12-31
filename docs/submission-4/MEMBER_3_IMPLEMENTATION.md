# Member 3 — Listing management

## Run locally

Use the existing Node, Prisma and SQLite setup in the README. Run `npm run db:setup` to add the four tables and regenerate Prisma Client. Run `node seed/improvements.cjs` to upsert the rule catalog on an existing installation, or `npm run db:seed` for the complete fictional demo fixtures. Keep the SQLite file and private upload directory together across restarts. No additional dependencies, secrets or external services are required.

## Journey

1. After a successful price analysis, **Improve the listing** opens `/improvements/[productId]?analysisId=...`. The server resolves the producer session and uses Member 2's `getAnalysedProduct({analysisId})`. The product identifier must match. The workflow never invokes analysis or quota consumption.
2. **Improve** shows the analysis snapshot, recommendations and estimates. Accepting or removing a suggestion saves the selection. Add only confirmed details. Choose the system, original or custom price. Save a draft before leaving the page to retain edits.
3. **Review** shows the producer, actual uploaded photos, selected changes, editable text, tags, language, marketplace, price and profit. A Premium producer can replace the draft text using the mock generator. Select **Approve and publish** to save the reviewed changes and approve that version.
4. **Publish** shows the approved listing at `/listings/[id]`. The separate `/m/etsy/[id]` and `/m/ebay/[id]` previews open in a new tab. Both are owner-only simulations. No marketplace account, payment, order or shipment is created.
5. **Listings** at `/listings` separates live listings from saved drafts and the latest unlisted analyses. A product revision change prevents further use of the obsolete draft. Reopen the product from Home and check its price again. Already published snapshots remain intact.

## Data and rules

The `ListingDraft.analysisId` primary key references a single PriceAnalysis, which already constrains the producer and product with a composite foreign key. This avoids separate ownership fields that could disagree. ListingDraft stores the workflow step, version, price mode, selected price, language, marketplace, title, description, tags and generation mode. AcceptedImprovement uses a draft/rule composite ID and records the cost, uplift and producer-supplied detail. Listing has a unique draft FK, status, currency, maker name and town snapshot, approval time and publication time. A published draft is immutable through the API. Product photos come from the Member 2 analysis snapshot.

ImprovementRule has 54 base entries and 13 type-specific replacements across nine categories. Each category has six ordered slots. The type identified from the supplied title and description replaces only applicable slots. Examples include fabric length for sarees, strap length for crochet bags and drainage for flower pots. Translation keys reference English, Sinhala and Tamil dictionaries. Free includes the first three slots. Starter and Premium include all six under the existing plan rules. Only Premium has mock generation. Server checks reject duplicate, inapplicable and locked selections.

## Pricing and content

The suggested LKR price is the market recommendation plus accepted uplift. The producer can instead keep the original price or set a custom amount. The selected fee uses the shared Member 2 assumptions (Etsy 6.5%, eBay 13%). Profit is the selected selling price less production cost, accepted costs, rounded fee and the shipping estimate from the analysis. USD uses the saved exchange rate. Values are illustrative, rounded to cents and never guaranteed. Negative profit displays a warning.

The offline-capable template logic requires no API key. It uses the selected language, product type, category-specific material wording, supplied description, producer name and town. Only nonempty confirmed details are added from accepted suggestions. The generator does not infer certification, origin, health effects or completion of suggested changes. It retains producer-entered text in its original language. Review wording and tags before approval. The listing service itself requires a connection.

## API

All requests use the existing session cookie, producer role and same-origin API conventions. Use the existing JSON ok/data envelope. IDs below are UUIDs.

| Method and route | Behavior |
| --- | --- |
| POST /api/listing-drafts | Send productId and analysisId to open or create one draft. Returns the snapshot, form, rules and entitlements, or listingId if already published. |
| GET /api/listing-drafts/[analysisId] | Retrieve the existing owned draft and applicable rules. |
| PATCH /api/listing-drafts/[analysisId] | Send the full form from the last response, including version, step (3 or 4), priceMode (system, original or custom), finalPriceLKR, title, description, tags, marketplace, language and accepted entries with ruleId and detail. The server determines costs and prices. |
| POST /api/listing-drafts/[analysisId]/generate | Send the same form to generate and save editable mock content. |
| POST /api/listing-drafts/[analysisId]/publish | Send only approve set to true and the current version. Returns listingId. |
| GET /api/listings | Return listed and saved arrays for the authenticated producer. |
| GET /api/listings/[id] | Return a single approved listing. |
| GET /api/m/[market]/[id] | Return the approved listing only for the corresponding lowercase marketplace. |

Writes check the product revision inside a transaction. Version conflicts and stale products return 409. An owner must explicitly approve a reviewed draft with a valid price, title, description and tags. The server controls status, timestamps and generation mode. The approval transaction checks for an existing listing before creating one. Concurrent retries return the same identifier. A client cannot set LIVE through the draft form.

## Member 4 integration

In authenticated server code, import the shared type and retrieval functions.

```ts
import type { PublishedListing } from '@/lib/listing-contract'
import { getPublishedListing, getPublishedListings } from '@/lib/listings'

const eligible: PublishedListing[] = await getPublishedListings()
const listing: PublishedListing = await getPublishedListing(listingId)
```

Use listingId as the future order reference and recheck eligibility server-side. The helpers return only LIVE records for the signed-in producer. They supply productId, analysisId, producerId, title, photo (nullable), photos, finalPriceLKR, currency (LKR), marketplace, status, approvedAt and publishedAt as well as listing content and display information. Timestamps are ISO strings. Photo URLs require the owner session. Do not accept prices or producer IDs from an order client.

## Local verification

Use a dedicated, seeded SQLite database with fictional accounts and set BASE_URL to the running Next.js server. The browser scripts expect the English demo fixture and available quota. Set CHROMIUM_PATH if using system Chromium. The API scripts register separate test producers. Run from the repository root.

| Command | Result |
| --- | --- |
| npm run typecheck | Passed |
| npm test | 42 tests passed across four suites, including nine categories and three languages |
| npm run build | Passed using the default Turbopack production build |
| npm run test:api and npm run smoke | Passed Member 1 registration, session, profile, trial and navigation checks |
| node tests/product-api.mjs and node tests/product-browser.mjs | Passed Member 2 product ownership, photo, analysis, quota, offline, pricing and preview checks |
| node tests/listing-api.mjs | Passed owner checks, rule enforcement, version conflicts, mock generation, stale product rejection, approval requirements, concurrent retry and eligible listing retrieval |
| node tests/listing-browser.mjs | Passed photo upload through approval, draft reload and resume, new-tab eBay preview and listing dashboard. Improve, Review, Publish and Listings were checked at 360, 390, 430 and 1440 px in English, Sinhala and Tamil. |

The product browser suite now expects the working Improve screen, distinguishes the Green tea product heading from the preparation suggestion and checks the single-column layout at desktop widths. No external marketplace requests are part of testing.

An additional production-server restart check reopened the published eBay record and verified its saved price and uploaded photo. Chromium then resumed a saved draft with a Premium trial, generated Tamil text with a confirmed detail, approved the listing and opened the Etsy preview. The used analysis count remained unchanged.
