# Member 1 — Platform foundation
Implemented: welcome/language chooser, five-step registration, login by email or number, session-backed protected pages, profile edits, optional encrypted payout fields, simulated one-time trials, quota service, shared navigation, translations and voice helper.
The API uses SQLite through Prisma, bcryptjs hashes, random session tokens stored only as SHA-256 digests, and HTTP-only cookies. Payout secrets use AES-256-GCM with a configured 32-byte hex key.
Member 2: use the stable category IDs and usage service; add product and analysis models after coordinating the schema.
Member 3: use producer profile and active plan, own listing routes/models.
Member 4: replace order/payment/notification placeholders; use requireRole('REVIEWER') for reviewer endpoints; configure Docker and deploy.

## Verified at checkpoint
- Production build compiled and completed TypeScript validation.
- Unit tests: 9 passed.
- API smoke test passed against the production server: authentication, registration, duplicates, profile, language persistence, simulated trial and quota, trial reuse, logout and unauthorized route.
- Browser smoke: included, not executed (system Chromium missing; download blocked).
- The shared repo was initialized locally on feature/user-management. No GitHub remote was supplied.
