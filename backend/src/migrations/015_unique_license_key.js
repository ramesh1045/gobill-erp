// A license key identifies one customer's installation, so it must be unique
// across all dealers. Skipped (with a warning) if existing data already has
// duplicates; resolve them and add the index by hand.
module.exports = {
    name: '015_unique_license_key',
    version: 15,

    up: async (client) => {
        const dupes = await client.query(`
            SELECT license_key, COUNT(*) AS n FROM customers
             WHERE license_key IS NOT NULL AND license_key <> ''
             GROUP BY license_key HAVING COUNT(*) > 1
        `);
        if (dupes.rowCount) {
            console.warn(`015: ${dupes.rowCount} duplicate license key(s) in customers; unique index not created:`,
                dupes.rows.map((r) => r.license_key).join(', '));
            return;
        }
        await client.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS customers_license_key_key
                ON customers (upper(license_key))
             WHERE license_key IS NOT NULL AND license_key <> ''
        `);
    },
};
