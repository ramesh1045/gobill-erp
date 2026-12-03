# Exports the CURRENT structure (no data) of your local Go Bill database
# into database/schema/002_current_schema.sql.
#
# Run from the repo root in PowerShell:
#   .\database\scripts\export-schema.ps1 -DbName GoBillERPWeb -DbUser postgres
#
param(
    [string]$DbName = "GoBillERPWeb",
    [string]$DbUser = "postgres",
    [string]$DbHost = "localhost",
    [int]$DbPort = 5432,
    [string]$PgBin = "C:\Program Files\PostgreSQL\17\bin"
)

$ErrorActionPreference = "Stop"
$out = Join-Path $PSScriptRoot "..\schema\002_current_schema.sql"

& "$PgBin\pg_dump.exe" `
    --host $DbHost --port $DbPort --username $DbUser `
    --schema-only --no-owner --no-privileges `
    --file $out $DbName

Write-Host "Schema written to $out"
Write-Host "Check it contains no data, then commit it."
