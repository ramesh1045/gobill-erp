// Creates the 74 tables the backend uses that were never exported from the
// original developer database (see database/SCHEMA_GAPS.md).
//
// Columns and types are inferred from the SQL in src/controllers and
// src/services. Every statement is "IF NOT EXISTS", so on a database that
// already has these tables this only adds missing columns and never changes
// existing ones.
module.exports = {
    name: '010_create_missing_tables',
    version: 10,

    up: async (client) => {
    // account_expenses
    await client.query(`CREATE TABLE IF NOT EXISTS account_expenses (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE account_expenses
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS category TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS expense_date DATE,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // account_income
    await client.query(`CREATE TABLE IF NOT EXISTS account_income (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE account_income
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS category TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS income_date DATE,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // account_journals
    await client.query(`CREATE TABLE IF NOT EXISTS account_journals (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE account_journals
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS credit_account TEXT,
        ADD COLUMN IF NOT EXISTS debit_account TEXT,
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS journal_date DATE,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS reference_number TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // account_ledger_entries
    await client.query(`CREATE TABLE IF NOT EXISTS account_ledger_entries (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE account_ledger_entries
        ADD COLUMN IF NOT EXISTS account_name TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS credit NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS debit NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS entry_date DATE,
        ADD COLUMN IF NOT EXISTS reference_number TEXT,
        ADD COLUMN IF NOT EXISTS source_id INTEGER,
        ADD COLUMN IF NOT EXISTS source_type TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // account_transactions
    await client.query(`CREATE TABLE IF NOT EXISTS account_transactions (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE account_transactions
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS category TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS entry_type TEXT,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS payment_method TEXT,
        ADD COLUMN IF NOT EXISTS reference_number TEXT,
        ADD COLUMN IF NOT EXISTS transaction_date DATE,
        ADD COLUMN IF NOT EXISTS transaction_type TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // activation_requests
    await client.query(`CREATE TABLE IF NOT EXISTS activation_requests (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE activation_requests
        ADD COLUMN IF NOT EXISTS branch_name TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS data JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS dealer_name TEXT,
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS full_name TEXT,
        ADD COLUMN IF NOT EXISTS mobile TEXT,
        ADD COLUMN IF NOT EXISTS registration_date DATE,
        ADD COLUMN IF NOT EXISTS remarks TEXT,
        ADD COLUMN IF NOT EXISTS request_code TEXT,
        ADD COLUMN IF NOT EXISTS request_type TEXT,
        ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS username TEXT`);
    // backup_recent
    await client.query(`CREATE TABLE IF NOT EXISTS backup_recent (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE backup_recent
        ADD COLUMN IF NOT EXISTS backup_date DATE,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS result TEXT,
        ADD COLUMN IF NOT EXISTS size TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // backup_settings
    await client.query(`CREATE TABLE IF NOT EXISTS backup_settings (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE backup_settings
        ADD COLUMN IF NOT EXISTS auto_backup BOOLEAN,
        ADD COLUMN IF NOT EXISTS automatic_backups BOOLEAN,
        ADD COLUMN IF NOT EXISTS backup_health TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS frequency TEXT,
        ADD COLUMN IF NOT EXISTS google_drive_connected BOOLEAN,
        ADD COLUMN IF NOT EXISTS google_drive_email TEXT,
        ADD COLUMN IF NOT EXISTS google_drive_last_sync TIMESTAMP,
        ADD COLUMN IF NOT EXISTS google_drive_status TEXT,
        ADD COLUMN IF NOT EXISTS last_backup TIMESTAMP,
        ADD COLUMN IF NOT EXISTS last_backup_size TEXT,
        ADD COLUMN IF NOT EXISTS local_backup_path TEXT,
        ADD COLUMN IF NOT EXISTS local_backups BOOLEAN,
        ADD COLUMN IF NOT EXISTS next_run TIMESTAMP,
        ADD COLUMN IF NOT EXISTS onedrive_connected BOOLEAN,
        ADD COLUMN IF NOT EXISTS onedrive_connection TEXT,
        ADD COLUMN IF NOT EXISTS onedrive_last_sync TIMESTAMP,
        ADD COLUMN IF NOT EXISTS onedrive_status TEXT,
        ADD COLUMN IF NOT EXISTS retention TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // backup_status
    await client.query(`CREATE TABLE IF NOT EXISTS backup_status (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE backup_status
        ADD COLUMN IF NOT EXISTS backup_health TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS destination TEXT,
        ADD COLUMN IF NOT EXISTS last_backup TIMESTAMP,
        ADD COLUMN IF NOT EXISTS next_backup TIMESTAMP,
        ADD COLUMN IF NOT EXISTS restore_points INTEGER,
        ADD COLUMN IF NOT EXISTS retention TEXT,
        ADD COLUMN IF NOT EXISTS schedule TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // backup_tariff_tracking
    await client.query(`CREATE TABLE IF NOT EXISTS backup_tariff_tracking (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE backup_tariff_tracking
        ADD COLUMN IF NOT EXISTS backup_mode TEXT,
        ADD COLUMN IF NOT EXISTS backup_status TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS customer_name TEXT,
        ADD COLUMN IF NOT EXISTS expiry_date DATE,
        ADD COLUMN IF NOT EXISTS last_backup_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS plan_name TEXT,
        ADD COLUMN IF NOT EXISTS referral_id INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // bank_accounts
    await client.query(`CREATE TABLE IF NOT EXISTS bank_accounts (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE bank_accounts
        ADD COLUMN IF NOT EXISTS account_holder_name TEXT,
        ADD COLUMN IF NOT EXISTS account_number TEXT,
        ADD COLUMN IF NOT EXISTS bank_name TEXT,
        ADD COLUMN IF NOT EXISTS beneficiary_type TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS city TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS ifsc_code TEXT,
        ADD COLUMN IF NOT EXISTS kyc_status TEXT,
        ADD COLUMN IF NOT EXISTS mobile TEXT,
        ADD COLUMN IF NOT EXISTS pan_number TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS upi_id TEXT,
        ADD COLUMN IF NOT EXISTS verification_status TEXT`);
    // bank_beneficiaries
    await client.query(`CREATE TABLE IF NOT EXISTS bank_beneficiaries (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE bank_beneficiaries
        ADD COLUMN IF NOT EXISTS beneficiary TEXT,
        ADD COLUMN IF NOT EXISTS beneficiary_type TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS mobile TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // bank_payouts
    await client.query(`CREATE TABLE IF NOT EXISTS bank_payouts (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE bank_payouts
        ADD COLUMN IF NOT EXISTS beneficiary TEXT,
        ADD COLUMN IF NOT EXISTS beneficiary_type TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS payment_reference TEXT,
        ADD COLUMN IF NOT EXISTS payout_id TEXT,
        ADD COLUMN IF NOT EXISTS requested DATE,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // bank_transfers
    await client.query(`CREATE TABLE IF NOT EXISTS bank_transfers (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE bank_transfers
        ADD COLUMN IF NOT EXISTS beneficiary TEXT,
        ADD COLUMN IF NOT EXISTS beneficiary_type TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS completed DATE,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS initiated DATE,
        ADD COLUMN IF NOT EXISTS mode TEXT,
        ADD COLUMN IF NOT EXISTS reference TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS transaction_id TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // billing_documents
    await client.query(`CREATE TABLE IF NOT EXISTS billing_documents (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE billing_documents
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS document_date DATE,
        ADD COLUMN IF NOT EXISTS document_number TEXT,
        ADD COLUMN IF NOT EXISTS document_type TEXT,
        ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS party TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS taxable_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS total_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // branches
    await client.query(`CREATE TABLE IF NOT EXISTS branches (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE branches
        ADD COLUMN IF NOT EXISTS address TEXT,
        ADD COLUMN IF NOT EXISTS branch_code TEXT,
        ADD COLUMN IF NOT EXISTS branch_manager TEXT,
        ADD COLUMN IF NOT EXISTS branch_name TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS gst_number TEXT,
        ADD COLUMN IF NOT EXISTS mobile TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS warehouse TEXT`);
    // custom_addon_assignments
    await client.query(`CREATE TABLE IF NOT EXISTS custom_addon_assignments (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE custom_addon_assignments
        ADD COLUMN IF NOT EXISTS activation_date DATE,
        ADD COLUMN IF NOT EXISTS addon_id INTEGER,
        ADD COLUMN IF NOT EXISTS assigned_date DATE,
        ADD COLUMN IF NOT EXISTS assigned_to TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS expiry_date DATE,
        ADD COLUMN IF NOT EXISTS party_type TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // custom_addon_features
    await client.query(`CREATE TABLE IF NOT EXISTS custom_addon_features (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE custom_addon_features
        ADD COLUMN IF NOT EXISTS addon_id INTEGER,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS feature_data JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // custom_addon_plan_mappings
    await client.query(`CREATE TABLE IF NOT EXISTS custom_addon_plan_mappings (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE custom_addon_plan_mappings
        ADD COLUMN IF NOT EXISTS addon_id INTEGER,
        ADD COLUMN IF NOT EXISTS available BOOLEAN,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS plan_name TEXT,
        ADD COLUMN IF NOT EXISTS price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // custom_addon_requests
    await client.query(`CREATE TABLE IF NOT EXISTS custom_addon_requests (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE custom_addon_requests
        ADD COLUMN IF NOT EXISTS addon_id INTEGER,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS party_name TEXT,
        ADD COLUMN IF NOT EXISTS party_type TEXT,
        ADD COLUMN IF NOT EXISTS request_id TEXT,
        ADD COLUMN IF NOT EXISTS requested_by TEXT,
        ADD COLUMN IF NOT EXISTS requested_date DATE,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // custom_addons
    await client.query(`CREATE TABLE IF NOT EXISTS custom_addons (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE custom_addons
        ADD COLUMN IF NOT EXISTS activation_status TEXT,
        ADD COLUMN IF NOT EXISTS addon_code TEXT,
        ADD COLUMN IF NOT EXISTS addon_name TEXT,
        ADD COLUMN IF NOT EXISTS billing_type TEXT,
        ADD COLUMN IF NOT EXISTS category TEXT,
        ADD COLUMN IF NOT EXISTS configuration_json JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS expiry_date DATE,
        ADD COLUMN IF NOT EXISTS module_key TEXT,
        ADD COLUMN IF NOT EXISTS plugin_identifier TEXT,
        ADD COLUMN IF NOT EXISTS plugin_version TEXT,
        ADD COLUMN IF NOT EXISTS price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS start_date DATE,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS validity_days INTEGER,
        ADD COLUMN IF NOT EXISTS version TEXT`);
    // customer_addon_requests
    await client.query(`CREATE TABLE IF NOT EXISTS customer_addon_requests (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE customer_addon_requests
        ADD COLUMN IF NOT EXISTS addon_id INTEGER,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS request_code TEXT,
        ADD COLUMN IF NOT EXISTS requested_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // customer_followups
    await client.query(`CREATE TABLE IF NOT EXISTS customer_followups (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE customer_followups
        ADD COLUMN IF NOT EXISTS assigned_staff_id INTEGER,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS city TEXT,
        ADD COLUMN IF NOT EXISTS company TEXT,
        ADD COLUMN IF NOT EXISTS contact_number TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_name TEXT,
        ADD COLUMN IF NOT EXISTS deal_value NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS followup_type TEXT,
        ADD COLUMN IF NOT EXISTS last_contact_date DATE,
        ADD COLUMN IF NOT EXISTS next_followup_date DATE,
        ADD COLUMN IF NOT EXISTS next_followup_time TIME,
        ADD COLUMN IF NOT EXISTS priority TEXT,
        ADD COLUMN IF NOT EXISTS remarks TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // customer_subscriptions
    await client.query(`CREATE TABLE IF NOT EXISTS customer_subscriptions (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE customer_subscriptions
        ADD COLUMN IF NOT EXISTS active_addons JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS auto_renew BOOLEAN,
        ADD COLUMN IF NOT EXISTS billing_cycle TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS expires_on DATE,
        ADD COLUMN IF NOT EXISTS plan_id INTEGER,
        ADD COLUMN IF NOT EXISTS plan_name TEXT,
        ADD COLUMN IF NOT EXISTS plan_type TEXT,
        ADD COLUMN IF NOT EXISTS renewal_status TEXT,
        ADD COLUMN IF NOT EXISTS started_on DATE,
        ADD COLUMN IF NOT EXISTS subscription_id TEXT,
        ADD COLUMN IF NOT EXISTS subscription_period_used INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // customer_vendors
    await client.query(`CREATE TABLE IF NOT EXISTS customer_vendors (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE customer_vendors
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS delivery_status TEXT,
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS orders_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS orders_count INTEGER,
        ADD COLUMN IF NOT EXISTS payment_status TEXT,
        ADD COLUMN IF NOT EXISTS pending_payment NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS phone TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS vendor_code TEXT,
        ADD COLUMN IF NOT EXISTS vendor_name TEXT`);
    // dealer_referral_code_activity
    await client.query(`CREATE TABLE IF NOT EXISTS dealer_referral_code_activity (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE dealer_referral_code_activity
        ADD COLUMN IF NOT EXISTS activity_type TEXT,
        ADD COLUMN IF NOT EXISTS code_id INTEGER,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS performed_by TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // dealer_referral_codes
    await client.query(`CREATE TABLE IF NOT EXISTS dealer_referral_codes (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE dealer_referral_codes
        ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS code TEXT,
        ADD COLUMN IF NOT EXISTS code_type TEXT,
        ADD COLUMN IF NOT EXISTS company_name TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS dealer_count INTEGER,
        ADD COLUMN IF NOT EXISTS dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS generated_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS month_date DATE,
        ADD COLUMN IF NOT EXISTS referral_count INTEGER,
        ADD COLUMN IF NOT EXISTS referral_id INTEGER,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS usage_count INTEGER`);
    // feature_request_history
    await client.query(`CREATE TABLE IF NOT EXISTS feature_request_history (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE feature_request_history
        ADD COLUMN IF NOT EXISTS changed_by TEXT,
        ADD COLUMN IF NOT EXISTS changed_by_name TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS feature_request_id INTEGER,
        ADD COLUMN IF NOT EXISTS new_status TEXT,
        ADD COLUMN IF NOT EXISTS old_status TEXT,
        ADD COLUMN IF NOT EXISTS remarks TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // feature_requests
    await client.query(`CREATE TABLE IF NOT EXISTS feature_requests (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE feature_requests
        ADD COLUMN IF NOT EXISTS admin_remarks TEXT,
        ADD COLUMN IF NOT EXISTS category TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS customer_name TEXT,
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS priority TEXT,
        ADD COLUMN IF NOT EXISTS referral_id INTEGER,
        ADD COLUMN IF NOT EXISTS request_code TEXT,
        ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS reviewed_by TEXT,
        ADD COLUMN IF NOT EXISTS reviewed_by_name TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS supporting_details TEXT,
        ADD COLUMN IF NOT EXISTS title TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // follow_up_tasks
    await client.query(`CREATE TABLE IF NOT EXISTS follow_up_tasks (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE follow_up_tasks
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_name TEXT,
        ADD COLUMN IF NOT EXISTS due_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS task_id TEXT,
        ADD COLUMN IF NOT EXISTS title TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // inventory_stock
    await client.query(`CREATE TABLE IF NOT EXISTS inventory_stock (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE inventory_stock
        ADD COLUMN IF NOT EXISTS barcode TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS item_name TEXT,
        ADD COLUMN IF NOT EXISTS product TEXT,
        ADD COLUMN IF NOT EXISTS quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS rate NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS reorder_level NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS sku TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS warehouse_id INTEGER`);
    // offer_redemptions
    await client.query(`CREATE TABLE IF NOT EXISTS offer_redemptions (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE offer_redemptions
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS invoice_id TEXT,
        ADD COLUMN IF NOT EXISTS offer_id INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // offers
    await client.query(`CREATE TABLE IF NOT EXISTS offers (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE offers
        ADD COLUMN IF NOT EXISTS applicable_customer_type TEXT,
        ADD COLUMN IF NOT EXISTS applicable_dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS applicable_plan TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS discount_type TEXT,
        ADD COLUMN IF NOT EXISTS discount_value NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS end_date DATE,
        ADD COLUMN IF NOT EXISTS is_active BOOLEAN,
        ADD COLUMN IF NOT EXISTS max_discount_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS maximum_discount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS minimum_purchase_value NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS offer_code TEXT,
        ADD COLUMN IF NOT EXISTS offer_id TEXT,
        ADD COLUMN IF NOT EXISTS offer_name TEXT,
        ADD COLUMN IF NOT EXISTS offer_type TEXT,
        ADD COLUMN IF NOT EXISTS per_customer_limit INTEGER,
        ADD COLUMN IF NOT EXISTS per_dealer_limit INTEGER,
        ADD COLUMN IF NOT EXISTS selected_customer_ids JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS specific_products JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS start_date DATE,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS total_usage_limit INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS usage_limit INTEGER,
        ADD COLUMN IF NOT EXISTS valid_from DATE,
        ADD COLUMN IF NOT EXISTS valid_until DATE`);
    // payment_orders
    await client.query(`CREATE TABLE IF NOT EXISTS payment_orders (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE payment_orders
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS currency TEXT,
        ADD COLUMN IF NOT EXISTS customer_email TEXT,
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS customer_mobile TEXT,
        ADD COLUMN IF NOT EXISTS customer_name TEXT,
        ADD COLUMN IF NOT EXISTS failure_reason TEXT,
        ADD COLUMN IF NOT EXISTS gateway TEXT,
        ADD COLUMN IF NOT EXISTS gateway_order_id TEXT,
        ADD COLUMN IF NOT EXISTS gateway_payment_id TEXT,
        ADD COLUMN IF NOT EXISTS invoice_id TEXT,
        ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS payment_method TEXT,
        ADD COLUMN IF NOT EXISTS signature TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // production_bom
    await client.query(`CREATE TABLE IF NOT EXISTS production_bom (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE production_bom
        ADD COLUMN IF NOT EXISTS bom_number TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS material_name TEXT,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS product_name TEXT,
        ADD COLUMN IF NOT EXISTS quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS unit TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // production_finished_goods
    await client.query(`CREATE TABLE IF NOT EXISTS production_finished_goods (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE production_finished_goods
        ADD COLUMN IF NOT EXISTS batch_no TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS product_name TEXT,
        ADD COLUMN IF NOT EXISTS production_date DATE,
        ADD COLUMN IF NOT EXISTS quality_status TEXT,
        ADD COLUMN IF NOT EXISTS quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // production_orders
    await client.query(`CREATE TABLE IF NOT EXISTS production_orders (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE production_orders
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS due_date DATE,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS order_date DATE,
        ADD COLUMN IF NOT EXISTS order_number TEXT,
        ADD COLUMN IF NOT EXISTS product_name TEXT,
        ADD COLUMN IF NOT EXISTS quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // production_plans
    await client.query(`CREATE TABLE IF NOT EXISTS production_plans (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE production_plans
        ADD COLUMN IF NOT EXISTS assigned_team TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS end_date DATE,
        ADD COLUMN IF NOT EXISTS product_name TEXT,
        ADD COLUMN IF NOT EXISTS start_date DATE,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS target_quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // production_raw_materials
    await client.query(`CREATE TABLE IF NOT EXISTS production_raw_materials (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE production_raw_materials
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS material_code TEXT,
        ADD COLUMN IF NOT EXISTS material_name TEXT,
        ADD COLUMN IF NOT EXISTS quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS reorder_level NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS unit TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS warehouse_name TEXT`);
    // production_work_orders
    await client.query(`CREATE TABLE IF NOT EXISTS production_work_orders (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE production_work_orders
        ADD COLUMN IF NOT EXISTS assigned_team TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS end_date DATE,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS product_name TEXT,
        ADD COLUMN IF NOT EXISTS production_order_id INTEGER,
        ADD COLUMN IF NOT EXISTS quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS start_date DATE,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS work_order_number TEXT`);
    // purchase_items
    await client.query(`CREATE TABLE IF NOT EXISTS purchase_items (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE purchase_items
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS discount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS gst_percent NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS product_id INTEGER,
        ADD COLUMN IF NOT EXISTS purchase_id INTEGER,
        ADD COLUMN IF NOT EXISTS purchase_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS qty NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS total NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // purchase_order_items
    await client.query(`CREATE TABLE IF NOT EXISTS purchase_order_items (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE purchase_order_items
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS product_name TEXT,
        ADD COLUMN IF NOT EXISTS purchase_order_id INTEGER,
        ADD COLUMN IF NOT EXISTS quantity NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS unit_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // purchase_orders
    await client.query(`CREATE TABLE IF NOT EXISTS purchase_orders (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE purchase_orders
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS expected_date DATE,
        ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS order_date DATE,
        ADD COLUMN IF NOT EXISTS reference TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS type TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS vendor TEXT`);
    // purchases
    await client.query(`CREATE TABLE IF NOT EXISTS purchases (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE purchases
        ADD COLUMN IF NOT EXISTS balance NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS bill_discount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS bill_number TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS due_date DATE,
        ADD COLUMN IF NOT EXISTS grand_total NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS gst NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS other_charges NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS payment_method TEXT,
        ADD COLUMN IF NOT EXISTS purchase_date DATE,
        ADD COLUMN IF NOT EXISTS purchase_number TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS subtotal NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS supplier TEXT,
        ADD COLUMN IF NOT EXISTS supplier_name TEXT,
        ADD COLUMN IF NOT EXISTS taxable NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS total NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS transport_charges NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS warehouse_name TEXT`);
    // referral_bank_details
    await client.query(`CREATE TABLE IF NOT EXISTS referral_bank_details (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE referral_bank_details
        ADD COLUMN IF NOT EXISTS account_holder_name TEXT,
        ADD COLUMN IF NOT EXISTS account_number TEXT,
        ADD COLUMN IF NOT EXISTS bank_name TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS ifsc TEXT,
        ADD COLUMN IF NOT EXISTS kyc_status TEXT,
        ADD COLUMN IF NOT EXISTS payout_method TEXT,
        ADD COLUMN IF NOT EXISTS payout_readiness TEXT,
        ADD COLUMN IF NOT EXISTS referrer_id INTEGER,
        ADD COLUMN IF NOT EXISTS registered_to TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS upi_id TEXT,
        ADD COLUMN IF NOT EXISTS verification_status TEXT`);
    // referral_payouts
    await client.query(`CREATE TABLE IF NOT EXISTS referral_payouts (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE referral_payouts
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS method TEXT,
        ADD COLUMN IF NOT EXISTS payout_reference TEXT,
        ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS reference TEXT,
        ADD COLUMN IF NOT EXISTS referrer_id INTEGER,
        ADD COLUMN IF NOT EXISTS requested_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // referral_profiles
    await client.query(`CREATE TABLE IF NOT EXISTS referral_profiles (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE referral_profiles
        ADD COLUMN IF NOT EXISTS account_status TEXT,
        ADD COLUMN IF NOT EXISTS active_customers INTEGER,
        ADD COLUMN IF NOT EXISTS address TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS conversion_rate NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS experience TEXT,
        ADD COLUMN IF NOT EXISTS full_name TEXT,
        ADD COLUMN IF NOT EXISTS joined_on DATE,
        ADD COLUMN IF NOT EXISTS mobile_number TEXT,
        ADD COLUMN IF NOT EXISTS organisation TEXT,
        ADD COLUMN IF NOT EXISTS plans_covered TEXT,
        ADD COLUMN IF NOT EXISTS profession TEXT,
        ADD COLUMN IF NOT EXISTS referral_code TEXT,
        ADD COLUMN IF NOT EXISTS referral_code_uses INTEGER,
        ADD COLUMN IF NOT EXISTS territory TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailer_commission_history
    await client.query(`CREATE TABLE IF NOT EXISTS retailer_commission_history (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailer_commission_history
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS period TEXT,
        ADD COLUMN IF NOT EXISTS retailer_id INTEGER,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailer_commission_rules
    await client.query(`CREATE TABLE IF NOT EXISTS retailer_commission_rules (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailer_commission_rules
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS min_sale NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS rate NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS rule_name TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailer_incentive_history
    await client.query(`CREATE TABLE IF NOT EXISTS retailer_incentive_history (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailer_incentive_history
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS incentive_date DATE,
        ADD COLUMN IF NOT EXISTS retailer_id INTEGER,
        ADD COLUMN IF NOT EXISTS rule_name TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailer_incentive_rules
    await client.query(`CREATE TABLE IF NOT EXISTS retailer_incentive_rules (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailer_incentive_rules
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS reward NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS rule_name TEXT,
        ADD COLUMN IF NOT EXISTS threshold NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailer_referral_history
    await client.query(`CREATE TABLE IF NOT EXISTS retailer_referral_history (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailer_referral_history
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS referral_code TEXT,
        ADD COLUMN IF NOT EXISTS referral_date DATE,
        ADD COLUMN IF NOT EXISTS referred_name TEXT,
        ADD COLUMN IF NOT EXISTS retailer_id INTEGER,
        ADD COLUMN IF NOT EXISTS reward NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailer_targets
    await client.query(`CREATE TABLE IF NOT EXISTS retailer_targets (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailer_targets
        ADD COLUMN IF NOT EXISTS achieved_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS period TEXT,
        ADD COLUMN IF NOT EXISTS retailer_id INTEGER,
        ADD COLUMN IF NOT EXISTS target_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailer_wallet_transactions
    await client.query(`CREATE TABLE IF NOT EXISTS retailer_wallet_transactions (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailer_wallet_transactions
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS note TEXT,
        ADD COLUMN IF NOT EXISTS retailer_id INTEGER,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS transaction_date DATE,
        ADD COLUMN IF NOT EXISTS transaction_type TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // retailers
    await client.query(`CREATE TABLE IF NOT EXISTS retailers (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE retailers
        ADD COLUMN IF NOT EXISTS address TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS city TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS gst_number TEXT,
        ADD COLUMN IF NOT EXISTS mobile_number TEXT,
        ADD COLUMN IF NOT EXISTS pan_number TEXT,
        ADD COLUMN IF NOT EXISTS referral_code TEXT,
        ADD COLUMN IF NOT EXISTS retailer_code TEXT,
        ADD COLUMN IF NOT EXISTS retailer_name TEXT,
        ADD COLUMN IF NOT EXISTS state TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS wallet_balance NUMERIC(14,2)`);
    // sales_daily_plans
    await client.query(`CREATE TABLE IF NOT EXISTS sales_daily_plans (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE sales_daily_plans
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS executive_name TEXT,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS objective TEXT,
        ADD COLUMN IF NOT EXISTS plan_date DATE,
        ADD COLUMN IF NOT EXISTS planned_sales NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS planned_visits INTEGER,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // sales_executives
    await client.query(`CREATE TABLE IF NOT EXISTS sales_executives (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE sales_executives
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS executive_name TEXT,
        ADD COLUMN IF NOT EXISTS phone TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // sales_gps_attendance
    await client.query(`CREATE TABLE IF NOT EXISTS sales_gps_attendance (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE sales_gps_attendance
        ADD COLUMN IF NOT EXISTS attendance_date DATE,
        ADD COLUMN IF NOT EXISTS check_in_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS check_in_latitude NUMERIC(10,7),
        ADD COLUMN IF NOT EXISTS check_in_longitude NUMERIC(10,7),
        ADD COLUMN IF NOT EXISTS check_out_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS check_out_latitude NUMERIC(10,7),
        ADD COLUMN IF NOT EXISTS check_out_longitude NUMERIC(10,7),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS executive_name TEXT,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // sales_incentives
    await client.query(`CREATE TABLE IF NOT EXISTS sales_incentives (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE sales_incentives
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS executive TEXT,
        ADD COLUMN IF NOT EXISTS incentive_percent NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS period TEXT,
        ADD COLUMN IF NOT EXISTS rule_note TEXT,
        ADD COLUMN IF NOT EXISTS sales_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // sales_targets
    await client.query(`CREATE TABLE IF NOT EXISTS sales_targets (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE sales_targets
        ADD COLUMN IF NOT EXISTS achieved_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS executive TEXT,
        ADD COLUMN IF NOT EXISTS period TEXT,
        ADD COLUMN IF NOT EXISTS target_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // sales_territories
    await client.query(`CREATE TABLE IF NOT EXISTS sales_territories (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE sales_territories
        ADD COLUMN IF NOT EXISTS city TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS executive_name TEXT,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS state TEXT,
        ADD COLUMN IF NOT EXISTS territory_name TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // software_packages
    await client.query(`CREATE TABLE IF NOT EXISTS software_packages (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE software_packages
        ADD COLUMN IF NOT EXISTS access TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS file_name TEXT,
        ADD COLUMN IF NOT EXISTS platform TEXT,
        ADD COLUMN IF NOT EXISTS ready_to_download BOOLEAN,
        ADD COLUMN IF NOT EXISTS requires TEXT,
        ADD COLUMN IF NOT EXISTS size_mb NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS software TEXT,
        ADD COLUMN IF NOT EXISTS type TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS updated_date DATE,
        ADD COLUMN IF NOT EXISTS version TEXT`);
    // staff_call_activities
    await client.query(`CREATE TABLE IF NOT EXISTS staff_call_activities (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE staff_call_activities
        ADD COLUMN IF NOT EXISTS activity_date DATE,
        ADD COLUMN IF NOT EXISTS activity_time TIME,
        ADD COLUMN IF NOT EXISTS activity_type TEXT,
        ADD COLUMN IF NOT EXISTS call_type TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS duration INTEGER,
        ADD COLUMN IF NOT EXISTS lead_id INTEGER,
        ADD COLUMN IF NOT EXISTS next_follow_up TEXT,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS outcome TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // staff_leads
    await client.query(`CREATE TABLE IF NOT EXISTS staff_leads (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE staff_leads
        ADD COLUMN IF NOT EXISTS company TEXT,
        ADD COLUMN IF NOT EXISTS contact_name TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS deal_value NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS lead_code TEXT,
        ADD COLUMN IF NOT EXISTS mobile TEXT,
        ADD COLUMN IF NOT EXISTS next_follow_up TEXT,
        ADD COLUMN IF NOT EXISTS remarks TEXT,
        ADD COLUMN IF NOT EXISTS source TEXT,
        ADD COLUMN IF NOT EXISTS stage TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // stock_items
    await client.query(`CREATE TABLE IF NOT EXISTS stock_items (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE stock_items
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS in_stock INTEGER,
        ADD COLUMN IF NOT EXISTS item_name TEXT,
        ADD COLUMN IF NOT EXISTS rate NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS reorder NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS sku TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS stock_date DATE,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // subscription_plan_requests
    await client.query(`CREATE TABLE IF NOT EXISTS subscription_plan_requests (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE subscription_plan_requests
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS message TEXT,
        ADD COLUMN IF NOT EXISTS plan_id INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // subscription_plans
    await client.query(`CREATE TABLE IF NOT EXISTS subscription_plans (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE subscription_plans
        ADD COLUMN IF NOT EXISTS billing_cycle TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS devices_allowed INTEGER,
        ADD COLUMN IF NOT EXISTS grace_period_days INTEGER,
        ADD COLUMN IF NOT EXISTS included_modules JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS is_active BOOLEAN,
        ADD COLUMN IF NOT EXISTS plan_name TEXT,
        ADD COLUMN IF NOT EXISTS plan_type TEXT,
        ADD COLUMN IF NOT EXISTS price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS renewal_reminder_days INTEGER,
        ADD COLUMN IF NOT EXISTS seats_allowed INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS validity_days INTEGER`);
    // subscription_renewal_requests
    await client.query(`CREATE TABLE IF NOT EXISTS subscription_renewal_requests (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE subscription_renewal_requests
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS message TEXT,
        ADD COLUMN IF NOT EXISTS subscription_id INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // suppliers
    await client.query(`CREATE TABLE IF NOT EXISTS suppliers (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE suppliers
        ADD COLUMN IF NOT EXISTS address TEXT,
        ADD COLUMN IF NOT EXISTS city TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS email TEXT,
        ADD COLUMN IF NOT EXISTS gstin TEXT,
        ADD COLUMN IF NOT EXISTS name TEXT,
        ADD COLUMN IF NOT EXISTS opening_balance NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS phone TEXT,
        ADD COLUMN IF NOT EXISTS pincode TEXT,
        ADD COLUMN IF NOT EXISTS state TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // support_tickets
    await client.query(`CREATE TABLE IF NOT EXISTS support_tickets (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE support_tickets
        ADD COLUMN IF NOT EXISTS category TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS priority TEXT,
        ADD COLUMN IF NOT EXISTS related_software_module TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS subject TEXT,
        ADD COLUMN IF NOT EXISTS ticket TEXT,
        ADD COLUMN IF NOT EXISTS updated TIMESTAMP,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // tariff_plan_activity
    await client.query(`CREATE TABLE IF NOT EXISTS tariff_plan_activity (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE tariff_plan_activity
        ADD COLUMN IF NOT EXISTS activity TEXT,
        ADD COLUMN IF NOT EXISTS activity_date DATE,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS performed_by TEXT,
        ADD COLUMN IF NOT EXISTS plan_code TEXT,
        ADD COLUMN IF NOT EXISTS plan_id INTEGER,
        ADD COLUMN IF NOT EXISTS plan_name TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // tasks
    await client.query(`CREATE TABLE IF NOT EXISTS tasks (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE tasks
        ADD COLUMN IF NOT EXISTS assigned_staff_id INTEGER,
        ADD COLUMN IF NOT EXISTS completion_percentage INTEGER,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS created_by TEXT,
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS due_date DATE,
        ADD COLUMN IF NOT EXISTS priority TEXT,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS task_number TEXT,
        ADD COLUMN IF NOT EXISTS title TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // vendor_deliveries
    await client.query(`CREATE TABLE IF NOT EXISTS vendor_deliveries (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE vendor_deliveries
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS delivered_date DATE,
        ADD COLUMN IF NOT EXISTS driver TEXT,
        ADD COLUMN IF NOT EXISTS po_reference TEXT,
        ADD COLUMN IF NOT EXISTS scheduled_date DATE,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS tracking_no TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS vehicle TEXT,
        ADD COLUMN IF NOT EXISTS vendor TEXT`);
    // vendor_payments
    await client.query(`CREATE TABLE IF NOT EXISTS vendor_payments (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE vendor_payments
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS due_date DATE,
        ADD COLUMN IF NOT EXISTS invoice_date DATE,
        ADD COLUMN IF NOT EXISTS paid NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS po_reference TEXT,
        ADD COLUMN IF NOT EXISTS reference TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS vendor TEXT`);
    },
};
