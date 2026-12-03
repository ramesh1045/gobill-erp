# Go Bill ERP: frontend

React 19 + TanStack Start (file-based routing), Tailwind 4, shadcn/ui. Originally generated with Lovable.

## Run locally

```bash
bun install          # or: npm install
cp .env.example .env.local
bun run dev          # http://localhost:8080
```

Sign-in goes through the backend (`POST /api/auth/login`), so start `../backend` first and set `VITE_API_URL` in `.env.local`. For one account per role locally, run `npm run seed-dev-users -- "YourPass@123"` in `../backend`: it creates `admin@gobill.com`, `dealer@gobill.com`, `referral@gobill.com`, `staff@gobill.com` and `user@gobill.com` (login IDs `admin`, `dealer`, ...).

## Where things are

| Path | What it is |
|---|---|
| `src/routes/` | One file per page. `app.*` = admin console, `dashboard.<role>.*` = dealer/referral/staff/user portals, `login.*` = sign-in pages |
| `src/lib/*-data.ts`, `src/lib/*-store.ts` | Demo data and browser-storage stores used by most portal pages |
| `src/lib/api.ts` | Supabase helpers used by the ERP pages (sales, purchase, customers, ...) |
| `src/hooks/use-auth.ts`, `src/lib/api-client.ts` | Sign-in, session and role, backed by the backend JWT. `api()` sends the token on every call |
| `src/components/auth/RoleGuard` | Client-side role check per area |
| `supabase/migrations/` | Supabase schema for the prototype tables |

## Status

This is a UI prototype. Most portals run on demo data stored in the browser, and sign-in is not real. The plan for connecting it to `../backend` is in `../docs/`.

Legacy redirect routes (`admin.*.tsx`, `app.admin.builder.*.tsx`, ...) keep old URLs working and point to the current pages. They are intentional.

The original Lovable routing brief is kept in `../docs/frontend-routing-brief.md`.
