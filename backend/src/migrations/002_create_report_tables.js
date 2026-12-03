module.exports = {
    version: 2,

    name: '002_create_report_tables',

    up: async (client) => {

        

        await client.query(`
            CREATE TABLE IF NOT EXISTS dealer_commission_transactions (

                id SERIAL PRIMARY KEY,

                dealer_id INTEGER,

                reference_type VARCHAR(100),

                reference_id INTEGER,

                commission_amount DECIMAL(15,2) DEFAULT 0,

                tds_amount DECIMAL(15,2) DEFAULT 0,

                net_amount DECIMAL(15,2) DEFAULT 0,

                status VARCHAR(30) DEFAULT 'Pending',

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);


        

        await client.query(`
            CREATE TABLE IF NOT EXISTS dealer_payouts (

                id SERIAL PRIMARY KEY,

                dealer_id INTEGER,

                amount DECIMAL(15,2) NOT NULL,

                payout_status VARCHAR(30) DEFAULT 'Pending',

                payment_reference VARCHAR(150),

                paid_at TIMESTAMP,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);


        

        await client.query(`
            CREATE TABLE IF NOT EXISTS referral_commission_transactions (

                id SERIAL PRIMARY KEY,

                referral_id INTEGER,

                reference_type VARCHAR(100),

                reference_id INTEGER,

                commission_amount DECIMAL(15,2) DEFAULT 0,

                status VARCHAR(30) DEFAULT 'Pending',

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);


       

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_dealer_commission_dealer
            ON dealer_commission_transactions(dealer_id);
        `);


        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_dealer_commission_status
            ON dealer_commission_transactions(status);
        `);


        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_dealer_payout_status
            ON dealer_payouts(payout_status);
        `);


        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_referral_commission_referral
            ON referral_commission_transactions(referral_id);
        `);

    }
};