module.exports = {
    name: '006_dealer_dashboard',
    version: 6,

    up: async (client) => {

        // -----------------------------------------
        // ADD DEALER ID TO CUSTOMERS
        // -----------------------------------------

        await client.query(`
            ALTER TABLE customers
            ADD COLUMN IF NOT EXISTS dealer_id INTEGER;
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_customers_dealer_id
            ON customers(dealer_id);
        `);

        // -----------------------------------------
        // ADD CREDIT LIMIT TO DEALERS
        // -----------------------------------------

        await client.query(`
            ALTER TABLE dealers
            ADD COLUMN IF NOT EXISTS credit_limit DECIMAL(15,2)
            DEFAULT 0;
        `);

        // -----------------------------------------
        // DEALER DASHBOARD INDEXES
        // -----------------------------------------

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_licenses_dealer_name
            ON licenses(dealer_name);
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_invoices_customer_id
            ON invoices(customer_id);
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_payments_invoice_id
            ON payments(invoice_id);
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_id
            ON follow_ups(lead_id);
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_notifications_created_at
            ON notifications(created_at);
        `);
    }
};