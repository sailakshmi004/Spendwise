# SpendWise

A self-hosted personal money manager for tracking income, expenses, monthly budgets,
savings goals, and recurring payments.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui + Lucide icons
- PostgreSQL + Prisma (planned, Phase 1)
- Better Auth (planned, Phase 2)

## Local setup

```bash
npm install
cp .env.example .env   # then fill in DATABASE_URL
npm run dev            # http://localhost:3001
```

Port 3001 is used because port 3000 is already taken on this machine.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build on port 3001 |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check without emitting |

## Status

Phase 0 (scaffold) complete. No features are implemented yet.
