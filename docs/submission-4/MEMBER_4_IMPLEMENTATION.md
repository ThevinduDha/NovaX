# Member 4 — Orders, Shipping, Payments and Notifications

## Completed

- Added persisted `Order`, `OrderStep`, `Payment`, and `Notification` models without duplicating Member 1–3 entities.
- Reviewer-only simulated order creation from `LIVE` published listings.
- Producer ownership checks for order reads, packing, handover, and tracking numbers.
- Reviewer-only shipping, delivery, and payment transitions with a strict state machine.
- Payment snapshots use `unit price × quantity`, marketplace fee, and shipping deduction; net payouts are clamped to zero and never include manufacturing cost.
- Payment history and summary, notification centre, unread bell polling, multilingual keys for English/Sinhala/Tamil, and mobile-first screens.
- Idempotent seed fixtures include a real approved demo listing and received, packed, handed-over, shipped, delivered-pending, completed, and overdue orders.

## State and API

Order steps are `RECEIVED → PACKED → HANDED_OVER → SHIPPED → DELIVERED → PAID`. Producers can perform the first two transitions; reviewers perform the last three. Delivery creates one pending payment. Payment is sent only after delivery and the unique `Payment.orderId` prevents duplicates.

The catch-all API exposes `GET /api/orders`, `GET /api/orders/:id`, transition endpoints, payment history, notifications, and reviewer listing/order helpers.

## Setup

Windows: `npm.cmd ci`, `npm.cmd run db:setup`, `npm.cmd run db:seed`, then `npm.cmd run dev -- --hostname 127.0.0.1 --port 3000`.

Docker: `docker compose up --build`; `/app/data/dev.db` and `product-uploads` use named persistent volumes. Startup runs `prisma db push` and the idempotent seed; it does not reset the database. Docker build, container startup on port 3000, browser functionality, and persistence after restart were verified successfully.

Restart verification:

```powershell
docker compose up --build
# stop with Ctrl+C; do not remove volumes
docker compose up
```

Demo accounts: `producer@demo.example` / `DemoOnly!26`, and `reviewer@demo.example` / `DemoOnly!26`.

## Verification

- `npm.cmd run typecheck` — passed.
- `npm.cmd test` — passed: 5 files, 44 tests.
- `npm.cmd run build` — passed with Next.js 16.5.3 Turbopack.
- `npm.cmd run db:setup` and `npm.cmd run db:seed` — passed; repeated seed is idempotent for demo records.
- Docker build and runtime verification passed on Windows Docker Desktop. Prisma initialized the database, fictional seed data loaded successfully, and the container served the application on port 3000.

## Limitations

Transactions are deliberately simulated. There is no courier API, real marketplace checkout, bank transfer, or live international delivery. Manual browser testing and Docker persistence testing passed; automated browser coverage remains environment-dependent.
