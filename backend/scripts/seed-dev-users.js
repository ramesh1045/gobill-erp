// DEVELOPMENT ONLY. Creates one sign-in account per role so every portal can
// be opened against the real API:
//   admin@gobill.com, dealer@gobill.com, referral@gobill.com,
//   staff@gobill.com, user@gobill.com
// All get the password you pass. Existing accounts with these emails are
// reset to that password and role.
//
// Usage: npm run seed-dev-users -- "StrongPass@123"
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

const ACCOUNTS = [
    { role: 'Admin', email: 'admin@gobill.com', name: 'Admin User', login: 'admin' },
    { role: 'Dealer', email: 'dealer@gobill.com', name: 'Rahul Mehta', login: 'dealer' },
    { role: 'Referral', email: 'referral@gobill.com', name: 'Priya Nair', login: 'referral' },
    { role: 'Staff', email: 'staff@gobill.com', name: 'Arjun Verma', login: 'staff' },
    { role: 'User', email: 'user@gobill.com', name: 'Sneha Kulkarni', login: 'user' },
];

const main = async () => {
    if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed demo users in production');

    const password = process.argv[2];
    if (!password || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/.test(password)) {
        throw new Error('Usage: npm run seed-dev-users -- "StrongPass@123" (upper, lower, digit, special, 8+ chars)');
    }

    const hash = await bcrypt.hash(password, 12);
    const ids = {};
    for (const a of ACCOUNTS) {
        const { rows } = await pool.query(
            `INSERT INTO users (full_name, email, password, role, is_active, user_name, login_id, status)
             VALUES ($1, $2, $3, $4, true, $1, $5, 'Active')
             ON CONFLICT (email) DO UPDATE
                SET password = EXCLUDED.password, role = EXCLUDED.role, is_active = true,
                    status = 'Active', login_id = EXCLUDED.login_id
             RETURNING id, email, role`,
            [a.name, a.email, hash, a.role, a.login]
        );
        console.log(`${rows[0].role.padEnd(8)} #${rows[0].id} ${rows[0].email} (login ID: ${a.login})`);
        ids[a.role] = rows[0].id;
    }

    // Portal records owned by those accounts (migration 013 links them by user_id).
    const dealer = await upsertLinked('dealers', ids.Dealer,
        `INSERT INTO dealers (dealer_code, company_name, owner_name, email, phone, commission_rate, is_active, user_id)
         VALUES ('DLR-DEV-0001', 'Mehta Traders', 'Rahul Mehta', 'dealer@gobill.com', '9820011223', 10, true, $1)
         RETURNING id`);
    const referral = await upsertLinked('referral_profiles', ids.Referral,
        `INSERT INTO referral_profiles (referral_code, full_name, email, mobile_number, dealer_id, account_status, user_id)
         VALUES ('REF-DEV-0001', 'Priya Nair', 'referral@gobill.com', '9940055667', ${dealer}, 'Active', $1)
         RETURNING id`);
    const customer = await upsertLinked('customers', ids.User,
        `INSERT INTO customers (customer_name, email, mobile, dealer_id, referral_code, user_id)
         VALUES ('Sneha Kulkarni', 'user@gobill.com', '9760044552', ${dealer}, 'REF-DEV-0001', $1)
         RETURNING id`);
    console.log(`Portal records: dealer #${dealer}, referral profile #${referral}, customer #${customer}`);

    // Sample commission history for the dev dealer (only the first time).
    const { rowCount } = await pool.query('SELECT 1 FROM dealer_commissions WHERE dealer_id = $1 LIMIT 1', [dealer]);
    if (!rowCount) {
        const rows = [
            // reference, base, %, status, days ago
            ['INV-DEV-1001', 48000, 7.5, 'Paid', 60],
            ['INV-DEV-1002', 24000, 6, 'Approved', 25],
            ['SUB-DEV-2001', 96000, 9, 'Approved', 12],
            ['INV-DEV-1003', 24000, 6, 'Pending', 3],
        ];
        for (const [reference, base, pct, status, daysAgo] of rows) {
            const gross = (base * pct) / 100;
            const tds = gross * 0.05;
            await pool.query(
                `INSERT INTO dealer_commissions
                    (dealer_id, customer_name, reference, commission_type, base_amount, gross_commission,
                     commission_percent, tds_percentage, tds_amount, net_commission, status, created_at)
                 VALUES ($1, 'Sneha Kulkarni', $2, 'FLAT_PERCENTAGE', $3, $4, $5, 5, $6, $7, $8, NOW() - $9 * INTERVAL '1 day')`,
                [dealer, reference, base, gross, pct, tds, gross - tds, status, daysAgo]
            );
        }
        // The paid commission was settled by this payout.
        const paidNet = 48000 * 0.075 * 0.95;
        await pool.query(
            `INSERT INTO payouts (dealer_id, payout_id, amount, payout_status, payment_method, payment_reference,
                                  transfer_status, paid_at, created_at)
             VALUES ($1, 'PO-DEV-1', $2, 'Paid', 'Bank Transfer', 'NEFT-DEV-0001', 'Settled', NOW() - INTERVAL '55 days', NOW() - INTERVAL '58 days')`,
            [dealer, paidNet]
        );
        console.log('Sample dealer commissions and a paid payout added');
    }
};

/** Returns the id of the row in `table` linked to `userId`, inserting it with `insertSql` if missing. */
async function upsertLinked(table, userId, insertSql) {
    const existing = await pool.query(`SELECT id FROM ${table} WHERE user_id = $1`, [userId]);
    if (existing.rows.length) return existing.rows[0].id;
    return (await pool.query(insertSql, [userId])).rows[0].id;
}

main()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
