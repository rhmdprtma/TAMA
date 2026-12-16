# TAMA Stage 3 — Sandbox Wallet

## Added
- Wallet table with integer-rupiah balance stored in PostgreSQL.
- Immutable ledger entries for sandbox top-ups and transfers.
- Sandbox top-up endpoint with fixed test amounts; blocked when `NODE_ENV=production`.
- Sandbox transfer between registered TAMA accounts by phone number.
- Server-side balance checks and database transactions at Serializable isolation.
- UUID request IDs to avoid duplicate processing on retries.
- Activity history page connected to the backend ledger.
- Home page balance connected to the backend and clearly labeled as simulation.

## Security / limitations
- No real payment provider, QRIS, bank transfer, or real-money balance exists.
- Sandbox credits are test data only and are not redeemable.
- Frontend form input is validated again by the API.
- Backend source path is blocked from static serving.
- This stage has passed JavaScript syntax checks. PostgreSQL migration, Prisma client generation, integration tests, and browser/device tests have not been run in this environment.
