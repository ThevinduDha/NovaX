# Limitations — Member 1 checkpoint
- No real marketplace, banking, shipping or premium charges; premium trial is simulated.
- Home, listings, orders, payments and notifications are integrated application features; marketplace transactions remain simulated.
- Browser voice input is capability-dependent; browser recognition was not tested here.
- Sinhala and Tamil dictionaries require native-speaker review. Some brand names and technical abbreviations may remain conventional.
- Five-step registration retains values within the current session of the wizard, not across reloads; the local product queue is Member 2 scope.
- Basic in-memory authentication throttling is not production-grade. Secure cookies require HTTPS configuration.
- Payout fields are encrypted on write when configured; sensitive stored values are not returned to the UI. This MVP is not intended for real financial or identity data.
- Docker deployment is verified locally with Docker Desktop. Hosted deployment is still outside this checkpoint.
- Custom UI components were used instead of imported shadcn/ui components; forms use React state and shared Zod schemas rather than React Hook Form controllers.
- Manual browser testing of the Docker-hosted application passed on port 3000. The automated browser smoke test remains dependent on locally installed browser binaries.

## Member 2 update

Home now supports product drafts and sample market analysis. The original checkpoint above describes the earlier state. The following limitations apply to the product workflow.

- The 160 examples use fictional prices and original AI-generated product images. Similar variants can share an image. Sinhala and Tamil previews use shorter localized summaries. No live listings, transactions, image scoring or verified forecasts are involved. Exchange rates, fees, shipping, demand and sales ranges are illustrative.
- The interface supports three languages. Keyword mapping covers a small vocabulary. Native-speaker review remains advisable.
- Offline saves queue product fields in local browser storage while Home is open. Photos require a connection. There is no offline cold start or background worker. Avoid sensitive details in product text on shared devices.
- A single server needs persistent SQLite and upload storage. Removed photos are retained on disk to support historical analyses. There is no retention cleanup job.
- The improvement route validates both identifiers. Listing generation, publishing, orders and payments are integrated and simulated where external services are not used.
- Chromium checks ran for this update. The initial build used Webpack after a worker socket restriction. The v2 matching update passed the default Turbopack build.

## Member 3 update

The improvement placeholder described in the earlier checkpoints has been replaced. The mobile workflow supports improvement selection, draft review, approval, simulated publication and owner-only previews.

- Mock templates use translated wording and facts provided by producers. They do not verify claims or translate free-form text. Review generated copy before approval. No live LLM or marketplace service is connected.
- Improvement costs and price increases are illustrative estimates. Accepting a suggestion does not perform it. Change source details or photos in Home and reanalyse if needed.
- Listing edits require a connection. Save before leaving the editor. Stale product revisions require a fresh analysis. Approved listings are immutable in this MVP.
- Previews and photo links require the producer session. No public storefront, real transactions, order handling, fulfilment or earnings totals are provided.
# Member 4 additions

- Orders, shipping, payments and notifications are simulated. Reviewer controls do not call a marketplace, courier or bank.
- Docker build and startup were verified with `docker compose up --build`; the application ran on port 3000 and Prisma plus seed initialization completed successfully.
- Persistence was verified by stopping the container with `Ctrl+C`, restarting with `docker compose up`, and confirming saved application data remained available. No `docker compose down -v` was used.
