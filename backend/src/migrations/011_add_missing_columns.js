// Columns (and three notification tables) the code uses that the 2026-09-03
// schema snapshot does not have. Found by PREPARE-ing every SQL statement in
// src/ against a fresh database (see database/SCHEMA_GAPS.md).
// Every statement is "IF NOT EXISTS", so it is safe on the original dev
// database too.
module.exports = {
    name: '011_add_missing_columns',
    version: 11,

    up: async (client) => {
    // notification_announcements (new)
    await client.query(`CREATE TABLE IF NOT EXISTS notification_announcements (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE notification_announcements
        ADD COLUMN IF NOT EXISTS audience TEXT,
        ADD COLUMN IF NOT EXISTS body TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS expire_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS publish_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS status TEXT,
        ADD COLUMN IF NOT EXISTS title TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // notification_schedules (new)
    await client.query(`CREATE TABLE IF NOT EXISTS notification_schedules (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE notification_schedules
        ADD COLUMN IF NOT EXISTS active BOOLEAN,
        ADD COLUMN IF NOT EXISTS channel TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS name TEXT,
        ADD COLUMN IF NOT EXISTS recipients JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS repeat TEXT,
        ADD COLUMN IF NOT EXISTS run_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS template_id INTEGER,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // notification_templates (new)
    await client.query(`CREATE TABLE IF NOT EXISTS notification_templates (id SERIAL PRIMARY KEY)`);
    await client.query(`ALTER TABLE notification_templates
        ADD COLUMN IF NOT EXISTS body TEXT,
        ADD COLUMN IF NOT EXISTS channel TEXT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS module TEXT,
        ADD COLUMN IF NOT EXISTS name TEXT,
        ADD COLUMN IF NOT EXISTS subject TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // audit_logs
    await client.query(`ALTER TABLE audit_logs
        ADD COLUMN IF NOT EXISTS new_value TEXT,
        ADD COLUMN IF NOT EXISTS previous_value TEXT`);
    // bank_payouts
    await client.query(`ALTER TABLE bank_payouts
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2)`);
    // customers
    await client.query(`ALTER TABLE customers
        ADD COLUMN IF NOT EXISTS account_status TEXT,
        ADD COLUMN IF NOT EXISTS billing_address TEXT,
        ADD COLUMN IF NOT EXISTS business_name TEXT,
        ADD COLUMN IF NOT EXISTS business_registration_number TEXT,
        ADD COLUMN IF NOT EXISTS city TEXT,
        ADD COLUMN IF NOT EXISTS commission_percentage NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS commission_structure JSONB DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS company_name TEXT,
        ADD COLUMN IF NOT EXISTS contact_number TEXT,
        ADD COLUMN IF NOT EXISTS country TEXT,
        ADD COLUMN IF NOT EXISTS credit_limit INTEGER,
        ADD COLUMN IF NOT EXISTS customer_code TEXT,
        ADD COLUMN IF NOT EXISTS customer_type TEXT,
        ADD COLUMN IF NOT EXISTS gstin TEXT,
        ADD COLUMN IF NOT EXISTS last_follow_up DATE,
        ADD COLUMN IF NOT EXISTS license_key TEXT,
        ADD COLUMN IF NOT EXISTS license_status TEXT,
        ADD COLUMN IF NOT EXISTS mobile_number TEXT,
        ADD COLUMN IF NOT EXISTS notes TEXT,
        ADD COLUMN IF NOT EXISTS outstanding_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS pan_number TEXT,
        ADD COLUMN IF NOT EXISTS parent_dealer_mapping TEXT,
        ADD COLUMN IF NOT EXISTS pin_code TEXT,
        ADD COLUMN IF NOT EXISTS referral_code TEXT,
        ADD COLUMN IF NOT EXISTS shipping_address TEXT,
        ADD COLUMN IF NOT EXISTS state TEXT,
        ADD COLUMN IF NOT EXISTS subscription_expiry DATE,
        ADD COLUMN IF NOT EXISTS subscription_start DATE,
        ADD COLUMN IF NOT EXISTS subscription_status TEXT,
        ADD COLUMN IF NOT EXISTS tariff_plan TEXT`);
    // dealer_commissions
    await client.query(`ALTER TABLE dealer_commissions
        ADD COLUMN IF NOT EXISTS commission_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS commission_date DATE,
        ADD COLUMN IF NOT EXISTS commission_percent NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS customer_name TEXT,
        ADD COLUMN IF NOT EXISTS reference TEXT,
        ADD COLUMN IF NOT EXISTS transaction_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // dealers
    await client.query(`ALTER TABLE dealers
        ADD COLUMN IF NOT EXISTS branch_name TEXT,
        ADD COLUMN IF NOT EXISTS credit_utilized NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS kyc_status TEXT,
        ADD COLUMN IF NOT EXISTS monthly_target NUMERIC(14,2)`);
    // estimate_items
    await client.query(`ALTER TABLE estimate_items
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS discount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS hsn_sac TEXT,
        ADD COLUMN IF NOT EXISTS line_total NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS unit TEXT`);
    // estimates
    await client.query(`ALTER TABLE estimates
        ADD COLUMN IF NOT EXISTS billing_address TEXT,
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS business_name TEXT,
        ADD COLUMN IF NOT EXISTS estimate_discount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS place_of_supply TEXT,
        ADD COLUMN IF NOT EXISTS sales_person TEXT,
        ADD COLUMN IF NOT EXISTS shipping_address TEXT,
        ADD COLUMN IF NOT EXISTS tax NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS tax_type TEXT,
        ADD COLUMN IF NOT EXISTS terms TEXT,
        ADD COLUMN IF NOT EXISTS total NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS valid_until DATE`);
    // invoices
    await client.query(`ALTER TABLE invoices
        ADD COLUMN IF NOT EXISTS amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS balance_due NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS branch TEXT,
        ADD COLUMN IF NOT EXISTS business_name TEXT,
        ADD COLUMN IF NOT EXISTS description TEXT,
        ADD COLUMN IF NOT EXISTS gst NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS invoice_discount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS invoice_status TEXT,
        ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS payment_terms TEXT,
        ADD COLUMN IF NOT EXISTS place_of_supply TEXT,
        ADD COLUMN IF NOT EXISTS sales_person TEXT,
        ADD COLUMN IF NOT EXISTS shipping_address TEXT,
        ADD COLUMN IF NOT EXISTS total NUMERIC(14,2)`);
    // licenses
    await client.query(`ALTER TABLE licenses
        ADD COLUMN IF NOT EXISTS activation_date DATE,
        ADD COLUMN IF NOT EXISTS customer_id INTEGER,
        ADD COLUMN IF NOT EXISTS dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS license_status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // notifications
    await client.query(`ALTER TABLE notifications
        ADD COLUMN IF NOT EXISTS channel TEXT,
        ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP,
        ADD COLUMN IF NOT EXISTS module TEXT,
        ADD COLUMN IF NOT EXISTS read_status TEXT,
        ADD COLUMN IF NOT EXISTS recipient TEXT,
        ADD COLUMN IF NOT EXISTS type TEXT`);
    // payouts
    await client.query(`ALTER TABLE payouts
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS payment_method TEXT,
        ADD COLUMN IF NOT EXISTS payment_reference TEXT,
        ADD COLUMN IF NOT EXISTS payout_date DATE,
        ADD COLUMN IF NOT EXISTS payout_id TEXT,
        ADD COLUMN IF NOT EXISTS payout_status TEXT,
        ADD COLUMN IF NOT EXISTS transfer_status TEXT,
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // products
    await client.query(`ALTER TABLE products
        ADD COLUMN IF NOT EXISTS brand TEXT,
        ADD COLUMN IF NOT EXISTS category TEXT,
        ADD COLUMN IF NOT EXISTS cost_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS gst_percent NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS mrp NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS name TEXT,
        ADD COLUMN IF NOT EXISTS reorder_level INTEGER,
        ADD COLUMN IF NOT EXISTS sku TEXT`);
    // referral_commissions
    await client.query(`ALTER TABLE referral_commissions
        ADD COLUMN IF NOT EXISTS commission_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS commission_date DATE,
        ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS commission_reference TEXT,
        ADD COLUMN IF NOT EXISTS customer_name TEXT,
        ADD COLUMN IF NOT EXISTS reference TEXT,
        ADD COLUMN IF NOT EXISTS transaction_amount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`);
    // referrals
    await client.query(`ALTER TABLE referrals
        ADD COLUMN IF NOT EXISTS customer_count INTEGER,
        ADD COLUMN IF NOT EXISTS dealer_id INTEGER,
        ADD COLUMN IF NOT EXISTS referral_number TEXT`);
    // tariff_plan_features
    await client.query(`ALTER TABLE tariff_plan_features
        ADD COLUMN IF NOT EXISTS document_limit INTEGER,
        ADD COLUMN IF NOT EXISTS enabled BOOLEAN,
        ADD COLUMN IF NOT EXISTS module_name TEXT,
        ADD COLUMN IF NOT EXISTS usage_limit INTEGER,
        ADD COLUMN IF NOT EXISTS user_limit INTEGER`);
    // tariff_plans
    await client.query(`ALTER TABLE tariff_plans
        ADD COLUMN IF NOT EXISTS base_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS custom_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS dealer_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS discount NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS expiry_date DATE,
        ADD COLUMN IF NOT EXISTS final_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS grace_period_days INTEGER,
        ADD COLUMN IF NOT EXISTS promotional_price NUMERIC(14,2),
        ADD COLUMN IF NOT EXISTS renewal_period_days INTEGER,
        ADD COLUMN IF NOT EXISTS start_date DATE`);
    // tariff_subscriptions
    await client.query(`ALTER TABLE tariff_subscriptions
        ADD COLUMN IF NOT EXISTS dealer_name TEXT,
        ADD COLUMN IF NOT EXISTS payment_status TEXT,
        ADD COLUMN IF NOT EXISTS renewal_date DATE`);
    // warehouses
    await client.query(`ALTER TABLE warehouses
        ADD COLUMN IF NOT EXISTS address TEXT,
        ADD COLUMN IF NOT EXISTS code TEXT,
        ADD COLUMN IF NOT EXISTS name TEXT`);
    },
};
