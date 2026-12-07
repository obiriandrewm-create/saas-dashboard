# SaaS Dashboard

Multi-tenant SaaS starter built with the Next.js App Router, Prisma/Postgres, and NextAuth v5.

## Features

- **Authentication** — Email + password (argon2id), Google, GitHub, Microsoft Entra ID
- **MFA** — TOTP with encrypted secrets (AES-256-GCM envelope encryption) and hashed backup codes
- **Organizations & RBAC** — Owners/admins/members, invitations by email, member management
- **Billing** — Stripe subscriptions, checkout, billing portal, usage records, webhook reconciliation
- **Security** — Rate limiting, CSP + security headers, webhook idempotency via Redis
- **Workspace UI** — Dashboard, members, API keys, audit logs, plugins, settings

> **Demo status:** every page renders and the project builds and tests clean, but form saves on the
> settings pages are simulated in the browser (the API layer only covers auth, org members,
> invitations, billing and the Stripe webhook).

## Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) + React 18 + TypeScript |
| Database | PostgreSQL + Prisma 5 |
| Auth | NextAuth v5 (Credentials, Google, GitHub, Microsoft Entra ID) |
| Billing | Stripe 14 |
| Email | Resend (skipped when `RESEND_API_KEY` is unset) |
| Styling | Tailwind CSS v4 (CSS-first `@theme` tokens) |
| Lint / test | ESLint 9 (flat config), Vitest |

## Getting Started

```bash
cp .env.example .env        # fill DATABASE_URL + AUTH_SECRET at minimum
docker compose up -d        # postgres + redis (optional, for a local database)
npm install
npm run db:push             # create the schema
npm run dev                 # http://localhost:3000
```

`AUTH_SECRET` must be a random 32-byte base64 value: `openssl rand -base64 32`.

## Scripts

```bash
npm run dev          # next dev
npm run build        # production build
npm run start        # serve the build
npm run typecheck    # tsc --noEmit
npm run lint         # eslint (flat config)
npm test             # vitest (crypto + contrast gates)
npm run db:push      # apply Prisma schema
npm run db:migrate   # create a migration
npm run db:studio    # Prisma Studio
```

## API Surface

- `POST /api/auth/register`, `POST /api/auth/check-email`, `POST /api/auth/invitations/[token]/accept`
- `POST /api/auth/mfa/totp/{enable,verify,disable}`, `POST /api/auth/mfa/backup-codes/generate`
- `GET  /api/auth/[...nextauth]` (NextAuth handlers)
- `POST/GET /api/orgs/current/members`, `/api/orgs/[orgId]/members`, `/api/orgs/[orgId]/invitations`
- `GET  /api/billing/{subscription,usage,invoices}`, `POST /api/billing/portal`
- `POST /api/webhooks/stripe`
- `GET  /api/audit-logs`

## Security Notes

- Passwords use argon2id (`@node-rs/argon2`); TOTP secrets are encrypted with AES-256-GCM.
- `middleware.ts` sets CSP and security headers and rate-limits `/api/*` in memory
  (per instance — move to Redis/KV when running more than one instance).
- Stripe webhooks verify the signature and deduplicate event IDs in Redis.
- Every secret comes from environment variables; `.env` is git-ignored.

## Known Advisories

`next@15` bundles a PostCSS version with a moderate source-map disclosure advisory; the fix
requires Next 16 (breaking). The CI dependency gate fails only on critical advisories and Trivy
publishes the full list to code scanning.

## License

MIT
