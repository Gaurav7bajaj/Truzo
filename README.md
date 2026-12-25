# Truzo

A buyer website for new homes across Delhi NCR. Phase 1 is the foundation: design system, database, seed data, and buyer sign-in.

## Setup

1. Install Node.js 20 or newer.
2. Install dependencies:

```bash
npm install
```

3. Copy the environment file if you do not already have `.env`:

```bash
copy .env.example .env
```

4. Create the local database and load the demo catalogue:

```bash
npm run seed:reset
```

The default database is SQLite at `prisma/dev.db`. Postgres is not required. To switch, change `provider` in `prisma/schema.prisma` to `postgresql`, set `DATABASE_URL`, then push and seed again. See `DECISIONS.md`.

5. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo login

The one-time password is always `123456` while `NEXT_PUBLIC_DEMO_MODE=true` (or while `NODE_ENV` is not `production`).

| Role | Identifier |
|---|---|
| Buyer | `+91 90000 01234` |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests for price formatting, EMI, expert lookup, and deal expiry |
| `npm run seed:reset` | Push the schema, wipe rows, and seed again |
| `npm run db:seed` | Seed again (the script clears existing rows first) |

## Phase 1 map

- `/design` — the UI kit
- `/login` — mobile number, then OTP
- `/account` — buyer home, after sign-in

`/account` is refused for a signed-out visitor, both at the edge (`proxy.ts`) and again in the page.

The public marketing site, deals, chat, loans, and the buyer dashboard are the next phases.
