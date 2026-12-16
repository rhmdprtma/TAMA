# TAMA — Stage 4 changelog

## Public-access and safety improvements
- Public self-registration remains available after deployment; account data stays in PostgreSQL.
- Indonesian mobile numbers are normalized to a canonical `+62` format for registration, login, and Sandbox transfers.
- Sandbox transfers now require the sender's six-digit PIN, verified using Argon2id.
- PIN transfer attempts are rate-limited to five per 15 minutes per source IP.
- Same-origin checks are applied to browser state-changing requests when an Origin header is present.
- API responses are marked `no-store`; static deployment blocks backend and project metadata files.
- Prisma CLI is installed as a production dependency and generated after install, supporting the documented Render build.
- Sandbox top-up is controlled by `ENABLE_SANDBOX_TOPUP` and disabled by default. If explicitly enabled, each account is capped at Rp500,000 per rolling 24 hours.
- Deployment instructions now explain public hosting and clearly distinguish demo functionality from regulated real-money payment services.

## Important
This release does not integrate bank transfers, QRIS, card payments, cash-in/cash-out, or any real-money rails. Do not collect real funds with this application.
