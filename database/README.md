# database/

Everything needed to create the Go Bill ERP PostgreSQL database.

```
database/
├── schema/
│   └── 001_base_schema.sql     # structure snapshot (52 tables, no data)
├── scripts/
│   ├── setup-local-db.sh       # create DB + load schema + run migrations
│   ├── export-schema.ps1       # dump your local schema (Windows)
│   └── export-schema.sh        # dump your local schema (macOS/Linux)
├── legacy/                     # old files kept for reference, not executed
└── SCHEMA_GAPS.md              # how the 74 never-exported tables were rebuilt
```

Incremental changes live next to the code that needs them, in
`backend/src/migrations/`, and run with `npm run migrate`.

## Fresh local database

```bash
# 1. create the database and load the base schema
createdb -U postgres gobill_erp
psql -U postgres -d gobill_erp -v ON_ERROR_STOP=1 -f database/schema/001_base_schema.sql

# 2. apply migrations (reads backend/.env), then check the schema against the code
cd backend && npm run migrate && npm run check-schema

# 3. create the first admin login
npm run create-admin -- "Your Name" you@company.com "StrongPass@123"
```

Or run `./database/scripts/setup-local-db.sh` for steps 1 and 2.

## Rules

- **No data in this folder.** Schema only. Backups stay out of git (`backend/src/backups/` is ignored).
- **Every schema change is a migration.** Add `backend/src/migrations/0NN_short_name.js` exporting `{ name, version, up(client) }`. The runner picks it up automatically and records it in `database_migrations`.
- **Never edit an applied migration.** Add a new one instead.

## Supabase (frontend prototype)

The frontend still has its own Supabase project, with migrations in
`frontend/supabase/migrations/`. Migration
`20261130120000_lock_down_prototype_policies.sql` removes the policies that let
anyone with the public key read and delete data. Push it with
`supabase db push`. Long term, the frontend should call the backend API and
the Supabase tables can be retired (see `docs/`).
