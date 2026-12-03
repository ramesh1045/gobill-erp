const fs = require('fs');
const path = require('path');

const MIGRATIONS_DIR = path.join(__dirname, '../migrations');

// Every file in src/migrations that exports { name, version, up(client) },
// in version order. New migrations are picked up automatically.
const loadMigrations = () =>
    fs
        .readdirSync(MIGRATIONS_DIR)
        .filter((file) => /^\d+_.+\.js$/.test(file))
        .map((file) => require(path.join(MIGRATIONS_DIR, file)))
        .filter((m) => m && m.name && Number.isInteger(m.version) && typeof m.up === 'function')
        .sort((a, b) => a.version - b.version);

/**
 * Runs pending migrations in a single transaction.
 * Returns the names of the migrations that were executed.
 */
const runPendingMigrations = async (pool) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        await client.query(`
            CREATE TABLE IF NOT EXISTS database_migrations (
                id SERIAL PRIMARY KEY,
                migration_name VARCHAR(255) UNIQUE NOT NULL,
                version INTEGER NOT NULL,
                executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        const { rows } = await client.query('SELECT migration_name FROM database_migrations');
        const done = new Set(rows.map((row) => row.migration_name));
        const executed = [];

        for (const migration of loadMigrations()) {
            if (done.has(migration.name)) continue;

            await migration.up(client);
            await client.query(
                'INSERT INTO database_migrations (migration_name, version) VALUES ($1, $2)',
                [migration.name, migration.version]
            );
            executed.push(migration.name);
        }

        await client.query('COMMIT');
        return executed;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

module.exports = { loadMigrations, runPendingMigrations };
