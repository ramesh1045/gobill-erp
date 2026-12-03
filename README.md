# Go Bill ERP

Multi-role billing and ERP platform (Admin, Dealer, Referral, Staff, User).

```
gobill-erp/
├── frontend/   # React + TanStack Start web app (UI prototype, Supabase + demo data)
├── backend/    # Node.js + Express REST API (PostgreSQL, JWT)
├── database/   # PostgreSQL schema, setup and export scripts
└── docs/       # analysis, specs, plans
```

## Quick start

1. **Database**: PostgreSQL 15+. See [`database/README.md`](database/README.md).
2. **Backend**: `cd backend && npm install && cp .env.example .env`, fill it in, then `npm run migrate && npm run dev`. See [`backend/README.md`](backend/README.md).
3. **Frontend**: `cd frontend && bun install && bun run dev`. See [`frontend/README.md`](frontend/README.md).

## Before you push

- Never commit `.env`, database backups or uploaded files (all are in `.gitignore`).
- Schema changes go in `backend/src/migrations/` as a new numbered file.
- After a schema change run `npm run check-schema` in `backend/`. It checks every SQL statement in the code against the database. See [`database/SCHEMA_GAPS.md`](database/SCHEMA_GAPS.md) for how the missing tables were rebuilt.

## Status (2026-11-30)

| Part | State |
|---|---|
| Frontend | Screens for all five dashboards. Sign-in uses the backend JWT. Most pages still run on demo data |
| Backend | About 500 endpoints covering the spec. All of `/api` now requires a JWT, with role rules in `src/config/routes.js` |
| Database | 52-table snapshot plus migrations 001-012, which rebuild the 74 tables that were never exported. `check-schema`: 0 problems |
