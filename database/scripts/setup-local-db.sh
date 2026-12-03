#!/usr/bin/env bash
# Creates a fresh local database with the base schema and all migrations.
# Usage: DB_NAME=gobill_erp DB_USER=postgres ./database/scripts/setup-local-db.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DB_NAME="${DB_NAME:-gobill_erp}"
DB_USER="${DB_USER:-postgres}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
PSQL=(psql --host "$DB_HOST" --port "$DB_PORT" --username "$DB_USER" -v ON_ERROR_STOP=1)

createdb --host "$DB_HOST" --port "$DB_PORT" --username "$DB_USER" "$DB_NAME"
"${PSQL[@]}" -d "$DB_NAME" -q -f "$ROOT/database/schema/001_base_schema.sql"

if [ -f "$ROOT/database/schema/002_current_schema.sql" ]; then
  echo "Note: 002_current_schema.sql exists. Load it into an EMPTY database instead of 001 when it is complete."
fi

(cd "$ROOT/backend" && npm run migrate)
echo "Database $DB_NAME is ready."
