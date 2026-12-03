#!/usr/bin/env bash
# Exports the CURRENT structure (no data) of your local Go Bill database
# into database/schema/002_current_schema.sql.
#
# Usage: DB_NAME=GoBillERPWeb DB_USER=postgres ./database/scripts/export-schema.sh
set -euo pipefail

DB_NAME="${DB_NAME:-GoBillERPWeb}"
DB_USER="${DB_USER:-postgres}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/schema/002_current_schema.sql"

pg_dump --host "$DB_HOST" --port "$DB_PORT" --username "$DB_USER" \
  --schema-only --no-owner --no-privileges --file "$OUT" "$DB_NAME"

echo "Schema written to $OUT"
