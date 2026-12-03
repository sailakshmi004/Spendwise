# SpendWise

A self-hosted personal money manager for tracking income, expenses, monthly budgets,
savings goals, and recurring payments.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui + Lucide icons
- Recharts for dashboard charts
- next-themes for light/dark mode; sonner for toast notifications
- PostgreSQL + Prisma 7 (driver adapter `@prisma/adapter-pg`)
- Better Auth (email + password, sessions in PostgreSQL)

## Local setup

```bash
npm install
cp .env.example .env   # fill in DATABASE_URL and BETTER_AUTH_SECRET
npm run db:deploy      # apply migrations (or: npm run db:migrate in development)
npm run dev            # http://localhost:3001
```

Generate the auth secret with `openssl rand -base64 32`. It must be at least 32
characters and must never be committed or exposed to the browser.

Port 3001 is used because port 3000 is already taken on this machine.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Generates Prisma Client, then builds |
| `npm run start` | Serves the production build on port 3001 |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check without emitting |
| `npm test` | Unit tests (`node:test`) for money and date helpers |
| `npm run db:migrate` | Create + apply a migration in development |
| `npm run db:deploy` | Apply pending migrations (production) |
| `npm run db:seed` | Backfill default categories for users without any |
| `npm run db:studio` | Prisma Studio |
| `npm run db:generate` | Regenerate Prisma Client |

## Authentication

- Better Auth stores users in `user`, sessions in `session`, and scrypt password
  hashes in `account.password`. Plain-text passwords are never stored or logged.
- Sessions are httpOnly cookies, valid for 7 days and refreshed at most once a day.
- `src/lib/session.ts` exposes `getSession()` (request-deduplicated) and
  `requireUser()`. Every protected page and every Server Action derives the user
  from that session; a `userId` from the client is never trusted.
- Email verification is disabled for v1 because there is no mail server.
- Google sign-in is optional. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
  to enable the "Continue with Google" button; without them it is hidden.
  Register `http://localhost:3001/api/auth/callback/google` (and the production
  URL) as an authorized redirect URI in Google Cloud.
- Password and Google sign-in coexist: Better Auth stores one `account` row per
  provider. Implicit linking to an existing password account requires a
  verified email, so a password user must sign in first to link Google. The
  sign-in page explains this if Google reports it.

## Conventions that are easy to break

- **Every page that reads the session exports `export const instant = false`.** With
  Cache Components enabled, a route that reads the session cookie must opt out of
  instant-navigation validation, otherwise Next logs a blocking-render error.
- **There is no `(app)/loading.tsx` on purpose.** Next 16.4.6 emits an empty
  content slot for that boundary on blocking routes under Cache Components, so
  streamed page content never appears (`S:0` stays hidden). Authenticated pages
  render on the server before responding instead; form buttons still show their
  own pending state.
- **The Prisma adapter forces `timezone=UTC` on each connection.** Prisma 7's pg
  adapter rewrites `timestamptz` offsets to `+00:00` without converting, so a
  non-UTC database session stores and reads timestamps shifted by the server
  offset. Do not remove that option.
- **`logging.serverFunctions` is disabled** in `next.config.ts`: Next prints
  Server Action arguments in development, and those arguments include passwords.

## Data model

| Table | Purpose |
| --- | --- |
| `user`, `session`, `account`, `verification` | Better Auth core tables |
| `category` | Per-user income/expense categories |
| `transaction` | Income and expense entries |
| `budget` | One amount per category per month |
| `savings_goal` | Target amount, saved amount, target date |
| `recurring_payment` | Repeating bills with a next due date |

Money is `numeric(12,2)` everywhere and is handled as `Prisma.Decimal` in
TypeScript. Calendar days use `date` columns. Category references use composite
foreign keys `(categoryId, userId)`, so the database rejects cross-user links.
Amount and month invariants are enforced with `CHECK` constraints.

## Transactions

- Create, edit and delete income/expense entries from `/transactions`.
- Filters (search, type, category, month) live in the URL, so views are
  shareable and survive a refresh. All filtering happens in SQL.
- The summary cards always describe the filtered set, not the whole history.
- Results are capped at 200 rows; the total count is shown when the cap is hit.
- Every action re-validates with Zod and scopes writes by the session user. The
  composite `(categoryId, userId)` foreign key also blocks cross-user categories
  at the database level.

## CSV export and import

- **Export** from `/transactions` downloads the current filtered view as CSV
  (`date,type,amount,category,description`). The route validates the session
  (401 when signed out) and caps at 10,000 rows.
- **Import** at `/transactions/import`: upload a CSV, review the parsed preview,
  choose default expense/income categories, then import. Headers are matched
  case-insensitively and accept `date` (YYYY-MM-DD or DD/MM/YYYY), `amount` (or
  `debit`/`credit`), and optional `description`, `category`, `type`.
- Negative amounts and debit columns map to expenses; a `type` column wins over
  the sign.
- Rows identical to an existing transaction (same date, type, amount, category
  and description) are skipped, so re-importing the same file is safe.
- The server re-validates every row and caps the import at 2,000 rows.

## Dashboard

- Month selector in the URL (`/dashboard?month=2026-11`), defaulting to the
  current month in `Asia/Kolkata`.
- Cards: month income, month expenses, all-time balance (income minus expenses),
  and total saved across savings goals (₹0 until goals are added).
- Six-month income vs expense bars, plus a category donut for the selected month
  (top 7 categories with the remainder folded into "Other").
- Recent transactions and the next five upcoming bills (with overdue labels)
  are shown side by side.
- Chart values are converted to numbers for scaling only; totals come from
  `Decimal` sums in SQL.

## Budgets

- One budget per expense category per month. Saving the same category and month
  again updates the amount (backed by a database unique constraint).
- "Spent" is computed from that month's transactions, never stored, so it cannot
  drift from the ledger.
- Each row shows budgeted, spent, remaining (or over-by) and a progress bar.
  Over-budget rows turn red and the summary shows a negative remaining.
- Income categories are excluded from the picker and rejected server-side.
- The month is URL-driven: `/budgets?month=2026-11`.
- "Copy last month's budgets" fills the month from the previous one, skipping
  categories that already have a budget.

## Savings goals

- A goal has a name, target amount, saved amount (starts at 0) and target date.
- Progress is `saved / target`. The remaining amount is clamped at zero once the
  target is reached.
- Over-saving is allowed: the bar stops at 100% and the extra is reported as
  "over target".
- Goals whose target date has passed and are not complete are marked "Overdue".
- The dashboard savings card sums the saved amounts across all goals.

## Connected accounts

`/settings` lists how an account can sign in and lets a signed-in user connect
Google to the account they are already using.

- The list comes from the `account` table (one row per provider).
- "Connect Google" uses Better Auth's `linkSocial`, so existing data stays on
  the same user.
- Disconnecting is refused while it would leave no sign-in method, both in the
  UI and on the server (and Better Auth enforces the same rule).
- Linking an email/password account is the safe way to merge the two methods:
  implicit linking at sign-in is blocked for unverified local emails.

## Categories

- Every account starts with 18 seeded categories (4 income, 14 expense).
- `/categories` lists them by type with usage counts and colour.
- Add, rename, and recolour categories. The type is fixed after creation because
  changing it would invalidate existing transactions.
- A category referenced by transactions, budgets, or recurring payments cannot be
  deleted. The UI explains why, and the database foreign keys enforce it.
- Duplicate names per type are rejected (case-insensitive check plus the unique
  constraint).

## Theme and notifications

- A light/dark toggle sits in the sidebar footer and the mobile header. The first
  visit follows the operating system setting; the choice is stored locally and
  applied before the first paint, so there is no flash.
- Creates, updates, deletes, budget copies, password changes, and session
  sign-outs report success or failure with a toast. Form validation errors stay
  inline next to the field.

## Password and sessions

- `/settings` lets a password account change its password (current password
  required) and revoke all other sessions.
- A Google-only account can set a password, after which both methods work.

## Recurring payments

- A payment has a name, amount, frequency (weekly/monthly/quarterly/yearly), next
  due date, and an optional expense category.
- Status is derived at read time: Overdue, Due today, Due soon (next 7 days), or
  Upcoming. Paused payments are listed separately.
- Marking paid advances the due date by exactly one period and sets `lastPaidAt`.
  Month arithmetic clamps to the last valid day: 31 Jan + 1 month = 28 Feb.
- You can optionally record the expense while marking paid. The transaction and
  the schedule update run in one database transaction, so they cannot drift;
  leave the checkbox off if you already entered the expense manually.
- Reminders are in-app only; no email, SMS, or push notifications.

## Architecture

```
app/            routing + composition only
components/     presentation (ui/ = shadcn primitives, others are feature components)
lib/queries/    reads  (server-only; every query filters by userId)
lib/actions/    writes (session -> Zod -> ownership -> Prisma -> revalidate)
lib/validations shared Zod schemas used by both forms and actions
lib/prisma.ts   single PrismaClient with the pg driver adapter
lib/session.ts  getSession() and requireUser()
prisma/         schema, migrations, seed
```

**Read path.** A Server Component calls `requireUser()`, then a function in
`lib/queries/*` with `user.id`. Queries never accept a user id from the client
and always include it in the `where` clause.

**Write path.** A Client Component validates instantly with React Hook Form +
Zod, then calls a Server Action. The action repeats the same Zod validation on
the server, derives the user from the session, checks ownership (for example
that a category belongs to that user), writes with `userId` in the filter, and
revalidates the affected paths.

**Authorization depth.** Three independent layers: the route guard in
`(app)/layout.tsx`, the `requireUser()` call inside every action, and the
database itself (composite `(categoryId, userId)` foreign keys, `CHECK`
constraints, unique keys). A forged request cannot read or modify another
user's rows.

**Money.** `numeric(12,2)` in PostgreSQL, `Prisma.Decimal` in TypeScript, plain
strings at the client boundary. Numbers appear only for chart scaling and
`Intl` display formatting.

**Dates.** Calendar days (`date` columns) for transactions, budget months, due
dates and goal dates; `timestamptz` for audit fields. "Today" is resolved in
`Asia/Kolkata`, and the Prisma adapter pins the connection timezone to UTC so
timestamps round-trip correctly.

**Why these tools.** Next.js keeps UI, server logic and authorization in one
deployable without a separate API; Prisma gives a typed schema and reviewable
migrations; Better Auth provides maintained password hashing, sessions and
rate limiting without hand-rolling crypto.

## Security notes

- Passwords: scrypt hashes managed by Better Auth; never logged. Server Action
  argument logging is disabled in `next.config.ts`.
- Sessions: httpOnly cookies, 7 days, refreshed at most once per day.
- Rate limiting: Better Auth's built-in limiter is enabled automatically in
  production (60 s window, per IP). It is in-memory, which is fine for a single
  PM2 process; multiple instances would need shared storage.
- Input: every action re-validates with Zod; URL parameters are treated as
  untrusted and invalid values are dropped.
- Advisories: `npm audit` reports 3 high findings in `effect`, a transitive
  dependency of the Prisma **CLI**. It is build-time tooling, not runtime code.
  Do not run `npm audit fix --force`: it downgrades Prisma to v6 and breaks the
  driver adapter.

## Tests

| Command | What it covers |
| --- | --- |
| `npm test` | Unit tests: money, dates, recurring schedule, validations, totals |
| `npm run test:db` | Integration tests against PostgreSQL: filters, month ranges, summaries, trend, cross-user isolation |

The integration suite creates two temporary users, asserts exact query results,
and deletes them afterwards. It needs `DATABASE_URL` and runs with
`--conditions=react-server` so the `server-only` queries can be imported.

## Status

- Phase 0: scaffold — done
- Phase 1: database + Prisma — done
- Phase 2: authentication (sign-up, sign-in, sign-out, protected routes) — done
- Phase 3: responsive app shell, page header, empty states, error boundary — done
- Phase 4: transactions (create, edit, delete, search and filters) — done
- Phase 5: dashboard (summary, charts, recent activity) — done
- Phase 6: budgets (monthly limits, spending tracking, over-budget state) — done
- Phase 7: savings goals (targets, progress, over-saving, overdue) — done
- Phase 8: recurring payments (schedule, mark paid, pause, reminders) — done
- Phase 9: hardening (audits, a11y fixes, 404, integration tests, docs) — done
- Phase 11: category management — done
- Phase 12: Google sign-in and connected accounts — done
- Phase 13: record-expense on mark paid, password/sessions, upcoming bills, budget copy — done
- Phase 14: dark mode and toast notifications — done
- Phase 15: CSV export and import — done
- Remaining: deployment (Phase 10 guide)
