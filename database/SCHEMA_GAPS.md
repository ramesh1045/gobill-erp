# Schema gaps

**Status (2026-11-30): closed.** The backend used 74 tables, and about 135 columns on existing tables, that were not defined anywhere in this repository. They existed only in the original developer's local PostgreSQL. The original database was not available, so the definitions were rebuilt from the code:

| Migration | What it does |
|---|---|
| `010_create_missing_tables` | Creates the 74 tables listed below |
| `011_add_missing_columns` | Adds columns the code uses to 21 snapshot tables, and creates `notification_templates`, `notification_announcements`, `notification_schedules` |
| `012_reconcile_legacy_columns` | Where the snapshot and the code name the same value differently (`products.product_name` / `name`, `product_code` / `sku`, `warehouses.warehouse_name` / `name`, `estimates.expiry_date` / `valid_until`, `notifications.notification_type` / `type`), a trigger keeps both in sync. Drops NOT NULL from snapshot columns that current INSERTs do not fill |

Every statement in these migrations is `IF NOT EXISTS`, so running them on the original developer database is safe: they only add what is missing and never change existing columns.

## How it was verified

- `npm run check-schema` (in `backend/`) PREPAREs every static SQL statement in `src/` against the database. Result: 688 statements, 0 schema problems. Before these migrations: 472 problems.
- Every GET endpoint was called as Admin: 289 routes, no 5xx responses.

## Limits

Columns and types were inferred from how the code uses them, so:

- **Types are best guesses.** IDs compared with another table's `id` are `INTEGER`. Codes such as `payout_id` or `request_id`, which are searched with ILIKE, are `TEXT`. Money and quantities are `NUMERIC(14,2)`, `*_date` columns are `DATE`, `*_at` columns are `TIMESTAMP`, and everything else is `TEXT`.
- **No foreign keys and almost no NOT NULL or unique constraints** are declared on the new tables. Add them per module as each screen is connected to the API.
- **Queries built at runtime** (82 of them) are not covered by `check-schema`. They ran without errors in the GET sweep, but POST/PUT paths were not all exercised.
- If the original developer database turns up, export it (`database/scripts/export-schema.ps1`) and compare it with these migrations.

## Tables created by migration 010

`account_expenses`, `account_income`, `account_journals`, `account_ledger_entries`, `account_transactions`, `activation_requests`, `backup_recent`, `backup_settings`, `backup_status`, `backup_tariff_tracking`, `bank_accounts`, `bank_beneficiaries`, `bank_payouts`, `bank_transfers`, `billing_documents`, `branches`, `custom_addon_assignments`, `custom_addon_features`, `custom_addon_plan_mappings`, `custom_addon_requests`, `custom_addons`, `customer_addon_requests`, `customer_followups`, `customer_subscriptions`, `customer_vendors`, `dealer_referral_code_activity`, `dealer_referral_codes`, `feature_request_history`, `feature_requests`, `follow_up_tasks`, `inventory_stock`, `offer_redemptions`, `offers`, `payment_orders`, `production_bom`, `production_finished_goods`, `production_orders`, `production_plans`, `production_raw_materials`, `production_work_orders`, `purchase_items`, `purchase_order_items`, `purchase_orders`, `purchases`, `referral_bank_details`, `referral_payouts`, `referral_profiles`, `retailer_commission_history`, `retailer_commission_rules`, `retailer_incentive_history`, `retailer_incentive_rules`, `retailer_referral_history`, `retailer_targets`, `retailer_wallet_transactions`, `retailers`, `sales_daily_plans`, `sales_executives`, `sales_gps_attendance`, `sales_incentives`, `sales_targets`, `sales_territories`, `software_packages`, `staff_call_activities`, `staff_leads`, `stock_items`, `subscription_plan_requests`, `subscription_plans`, `subscription_renewal_requests`, `suppliers`, `support_tickets`, `tariff_plan_activity`, `tasks`, `vendor_deliveries`, `vendor_payments`

## Code fixes made while closing the gap

- `dealerDashboardController`: three queries read from `payout`, which does not exist. Changed to `payouts`.
- `auditLogsController.getFilterOptions`: selected `users.name`; `users` has `full_name`.
- `reportsController` GST list/summary/report: always sent 3 query parameters but used `$3` only when searching, so the endpoints failed with 500.

## Earlier fixes

- `audit_logs`: migration `008` adds the columns the Audit Logs screen reads.
- `users`: migration `009` adds the User Management columns to the authentication table.
- `007_create_users.js` (a Knex migration that would have created a second `users` table) is in `database/legacy/` and is not run.
