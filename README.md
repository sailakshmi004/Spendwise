# SpendWise

A self-hosted personal money manager for tracking income, expenses, monthly budgets,
savings goals, and recurring payments.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui + Lucide icons
- PostgreSQL + Prisma 7 (driver adapter `@prisma/adapter-pg`)
- Better Auth (planned, Phase 2)

## Local setup

```bash
npm install
cp .env.example .env   # then fill in DATABASE_URL
npx prisma migrate deploy   # or: npm run db:migrate
npm run dev                 # http://localhost:3001
```

Port 3001 is used because port 3000 is already taken on this machine.

`DATABASE_URL` must point at your own PostgreSQL database, for example:

```
postgresql://spendwise:PASSWORD@localhost:5432/spendwise_dev?schema=public
```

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

## Status

- Phase 0: scaffold — done
- Phase 1: database + Prisma — done
- Phase 2+: authentication and features — not implemented yet
