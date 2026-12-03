// Links dealer, referral-profile and customer records to the login account that owns
// them, so portal endpoints can check "is this my record?".
//
// Dealer and Referral logins are created by an Admin, so existing rows are
// linked by matching email (same role only). Customers are NOT linked by
// email, because anyone can register a User account with any email address;
// an Admin or the customer's dealer links them explicitly.
module.exports = {
    name: '013_link_portal_accounts',
    version: 13,

    up: async (client) => {
        for (const table of ['dealers', 'referral_profiles', 'customers']) {
            await client.query(`
                ALTER TABLE ${table}
                    ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL
            `);
            await client.query(`
                CREATE UNIQUE INDEX IF NOT EXISTS ${table}_user_id_key
                    ON ${table} (user_id) WHERE user_id IS NOT NULL
            `);
        }

        for (const [table, role] of [['dealers', 'Dealer'], ['referral_profiles', 'Referral']]) {
            // One row per user (the oldest) if several share an email.
            await client.query(
                `UPDATE ${table} t
                    SET user_id = m.user_id
                   FROM (
                        SELECT DISTINCT ON (u.id) r.id AS row_id, u.id AS user_id
                          FROM ${table} r
                          JOIN users u ON lower(u.email) = lower(r.email) AND u.role = $1
                         WHERE r.user_id IS NULL
                           AND NOT EXISTS (SELECT 1 FROM ${table} x WHERE x.user_id = u.id)
                         ORDER BY u.id, r.id
                   ) m
                  WHERE t.id = m.row_id`,
                [role]
            );
        }
    },
};
