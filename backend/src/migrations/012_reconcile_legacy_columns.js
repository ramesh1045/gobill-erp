// The 2026-09-03 snapshot and the current code name some columns differently
// (products.product_name vs products.name, ...). Migration 011 added the names
// the code uses; this one makes both work:
//
// 1. Pairs of columns that hold the same value are kept in sync by a trigger,
//    so a row written through either name can be read through the other.
// 2. NOT NULL is dropped from snapshot columns that current INSERTs do not
//    fill (they would otherwise fail at runtime).
const PAIRS = [
    // [table, column the code writes, legacy snapshot column]
    ['products', 'name', 'product_name'],
    ['products', 'sku', 'product_code'],
    ['warehouses', 'name', 'warehouse_name'],
    ['estimates', 'valid_until', 'expiry_date'],
    ['notifications', 'type', 'notification_type'],
];

const DROP_NOT_NULL = [
    ['dealer_commissions', 'dealer_id'],
    ['dealer_commissions', 'commission_type'],
    ['licenses', 'license_id'],
    ['payouts', 'referral_id'],
    ['tariff_plan_features', 'feature_id'],
    ...PAIRS.map(([table, , legacy]) => [table, legacy]),
];

module.exports = {
    name: '012_reconcile_legacy_columns',
    version: 12,

    up: async (client) => {
        const exists = async (table, column) =>
            (await client.query(
                `SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
                [table, column]
            )).rowCount > 0;

        for (const [table, column] of DROP_NOT_NULL) {
            if (await exists(table, column)) {
                await client.query(`ALTER TABLE ${table} ALTER COLUMN ${column} DROP NOT NULL`);
            }
        }

        const byTable = {};
        for (const [table, a, b] of PAIRS) {
            if ((await exists(table, a)) && (await exists(table, b))) (byTable[table] ??= []).push([a, b]);
        }

        for (const [table, pairs] of Object.entries(byTable)) {
            // Back-fill existing rows both ways.
            for (const [a, b] of pairs) {
                await client.query(`UPDATE ${table} SET ${a} = COALESCE(${a}, ${b}), ${b} = COALESCE(${b}, ${a})
                                     WHERE ${a} IS NULL OR ${b} IS NULL`);
            }

            // On insert, fill whichever side is empty. On update, copy the side that changed.
            const insert = pairs.map(([a, b]) => `
                NEW.${a} := COALESCE(NEW.${a}, NEW.${b});
                NEW.${b} := COALESCE(NEW.${b}, NEW.${a});`).join('');
            const update = pairs.map(([a, b]) => `
                IF NEW.${a} IS DISTINCT FROM OLD.${a} THEN NEW.${b} := NEW.${a};
                ELSIF NEW.${b} IS DISTINCT FROM OLD.${b} THEN NEW.${a} := NEW.${b};
                END IF;`).join('');

            await client.query(`
                CREATE OR REPLACE FUNCTION ${table}_sync_legacy_columns() RETURNS trigger AS $$
                BEGIN
                    IF TG_OP = 'INSERT' THEN ${insert}
                    ELSE ${update}
                    END IF;
                    RETURN NEW;
                END;
                $$ LANGUAGE plpgsql;
            `);
            await client.query(`DROP TRIGGER IF EXISTS ${table}_sync_legacy_columns ON ${table}`);
            await client.query(`
                CREATE TRIGGER ${table}_sync_legacy_columns
                BEFORE INSERT OR UPDATE ON ${table}
                FOR EACH ROW EXECUTE FUNCTION ${table}_sync_legacy_columns();
            `);
        }
    },
};
