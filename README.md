# Team NovaX

**SparkX '26**

## CeylonBridge.lk

CeylonBridge.lk is a mobile-first portal for Sri Lankan producers who want to sell their products abroad. The current implementation covers producer accounts, profile management, product drafts, illustrative market analysis, simulated listing publication, and simulated order, shipping, payment, and notification workflows.

- Choose English, Sinhala, or Tamil and complete a five-step producer registration.
- Sign in by email or Sri Lankan mobile number, edit the producer profile, and sign out.
- View the analysis allowance on the dashboard, compare plans, and start a one-time simulated Starter or Premium trial.
- Add up to three photos, save a product and check sample international prices, fees, profit and simulated demand. See [Member 2 implementation](docs/submission-4/MEMBER_2_IMPLEMENTATION.md).
- Optionally record fictional payout details. An encryption key is required to accept sensitive account or identity fields.
- Reviewers can create demo orders against approved live listings; producers can pack and hand over orders, track simulated delivery, and view simulated payouts and notifications.

## Technology and prerequisites

- Next.js 16.5.3 App Router, React 19.3.1, TypeScript 5.9.3, and Tailwind CSS 4.3.5.
- Next.js Route Handlers on Node.js, shared Zod validation, Prisma 6.19.0, and SQLite.
- Password-based authentication with bcryptjs, persisted sessions, and HTTP-only cookies.
- Use Node.js 22.12 or later on the 22.x line, or Node.js 24.x, with npm. Node.js 22.18.0 and npm 10.9.3 were verified on Windows. Git is needed to clone this repository. SQLite runs in-process, so setup requires no separate database server or Python.
- Dependency installation requires access to the public npm registry and Prisma's binary download service. Browser smoke testing uses Playwright with installed Chrome or Chromium.

## Run locally

Run the commands from the repository root. Use a fresh local database and fictional inputs for demo accounts and tests.

### Windows PowerShell

```powershell
if (-not (Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd run db:setup
npm.cmd run db:seed
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

### Linux

```bash
if [ ! -f .env ]; then cp .env.example .env; fi
npm ci
npm run db:setup
npm run db:seed
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). If the port is occupied, change `--port 3000` and use the same port in your browser and test `BASE_URL`.

`npm ci` installs the locked packages and generates Prisma Client. `db:setup` uses `prisma db push` to create or update the local schema. The default database is `prisma/dev.db`. This checkpoint has no migration history. `db:seed` adds the fictional producer and reviewer fixtures defined in [the seed script](seed/seed.cjs). Use those fixtures locally or register a new fictional producer through the app. Keep the seed accounts out of hosted provisioning.

### Docker

Run `docker compose up --build`. The image uses Node 22.18.0, installs OpenSSL for Prisma in both stages, runs Prisma schema synchronization and the idempotent fictional seed, and persists `/app/data/dev.db` and uploads in named volumes. Docker build and startup were verified successfully on Windows Docker Desktop.

To start the application:

```powershell
docker compose up --build
```

The application is available at [http://127.0.0.1:3000](http://127.0.0.1:3000). Stop it with `Ctrl+C` without deleting persistent data, then restart and verify persistence with:

```powershell
docker compose up
```

Browser testing confirmed the application works on port 3000, and saved data, SQLite records, demo seed data, and product uploads persisted after the container restart.

### Environment configuration

| Variable | Safe local configuration |
| --- | --- |
| `DATABASE_URL` | `file:./dev.db`. Prisma resolves the file relative to its schema. |
| `PAYOUT_ENCRYPTION_KEY` | Leave blank for basic onboarding. To test protected payout fields, generate and keep a local 32-byte key encoded as 64 hexadecimal characters. Use fictional data. |
| `SECURE_COOKIES` | `false` for local HTTP. Use `true` for HTTPS hosting. |
| `APP_ORIGIN` | Leave blank for same-host local development. Set the exact public origin for the hosted app. |

Keep local environment files, encryption keys, and database snapshots out of Git.

## Verification

From the repository root after installing dependencies:

| Check | Windows PowerShell | Linux |
| --- | --- | --- |
| Generate Next.js route types | `npm.cmd exec -- next typegen` | `npm exec -- next typegen` |
| Type-check | `npm.cmd run typecheck` | `npm run typecheck` |
| Unit tests | `npm.cmd test` | `npm test` |
| Production build | `npm.cmd run build` | `npm run build` |

With the app running, open a second terminal at the repository root. The smoke tests write fictional records to the local database.

```powershell
$env:BASE_URL = 'http://127.0.0.1:3000'
npm.cmd run test:api
$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm.cmd run smoke
```

```bash
BASE_URL=http://127.0.0.1:3000 npm run test:api
BASE_URL=http://127.0.0.1:3000 CHROMIUM_PATH="$(command -v chromium)" npm run smoke
```

Set `CHROMIUM_PATH` to your Chrome or Chromium executable. If neither is installed, install Playwright Chromium with `npm.cmd exec -- playwright install chromium` on Windows or `npm exec -- playwright install chromium` on Linux, then run browser smoke with `CHROMIUM_PATH` unset.

## Architecture and repository layout

Next.js renders the pages and serves the JSON API in the same Node.js process. The React client calls same-origin endpoints. Server code validates inputs, resolves the session cookie against SQLite, and uses Prisma to read and update profiles, subscriptions, and quota. Each new product analysis uses the shared quota service in the same transaction as the saved result.

| Path | Contents |
| --- | --- |
| `src/app/` | App Router pages, root layout, global styles, and API entry point |
| `src/components/` | Shared shell, navigation, forms, and Member 1 screens |
| `src/lib/` | Authentication, database access, payout field handling, quota, validation, and shared identifiers |
| `src/i18n/` | English, Sinhala, and Tamil dictionaries |
| `prisma/` | SQLite schema |
| `seed/` and `tests/` | Fictional account fixtures, unit tests, and API and browser smoke checks |
| `docs/submission-4/` | Implementation checkpoint and current limitations |

## Competition submissions

- [Submission 1 — Project proposal](docs/submission_1/)
- [Submission 2 — UI/UX prototype](docs/submission_2/)
- [Submission 3 — Audience and market validation](docs/submission_3/)
- [Submission 4 — Current limitations](docs/submission-4/LIMITATIONS.md)

## Known limitations and pending features

- Prices, listings, orders, shipping, payments, and notifications are simulated. No marketplace checkout, courier integration, or bank transfer is performed.
- Registration state lasts while navigating the wizard. Reloading clears unfinished registration. Speech recognition depends on browser support, and Sinhala and Tamil wording still needs native-speaker review.
- The test setup uses local SQLite and in-process login throttling. A hosted demo needs persistent storage and HTTPS configuration.
- Phase 2 found that malformed JSON returns HTTP 500 and that unlimited plan tips serialize as `null`. In both Phase 2 and the NovaX clean install, the first Windows `db:setup` attempt exited with a blank schema-engine error. The same command succeeded on a retry with temporary `RUST_LOG=info` and `DEBUG=prisma:*` in a local development shell. Retry setup before seeding if this recurs. The cause remains unconfirmed.
- The final hosted application and `docs/submission-4/demo-video.txt` are pending.

## Product analysis on an existing installation

Run `npm run db:setup` to extend the SQLite schema and `node seed/comparables.cjs` to upsert only the 160 sample listings. The full `npm run db:seed` includes those listings and the fictional accounts. Restart Next.js after regenerating Prisma Client. Keep the ignored `product-uploads/` directory and the SQLite database on persistent storage together.

Use Home to save a draft or check a price. Expand Saved products to resume work or reopen the last analysis. Select **Improve the listing** to open the improvement and review workflow.

## Listing management

On an existing installation, run `npm run db:setup` and `node seed/improvements.cjs` before restarting the server. The full seed includes the improvement rules. Use Listings to resume a draft or open an approved marketplace preview. Manual editing works on every plan. Premium offers mock listing generation without an API key. All publication is simulated.

See [Member 3 implementation and Member 4 integration](docs/submission-4/MEMBER_3_IMPLEMENTATION.md) for the approval API, pricing calculations and verification instructions.
