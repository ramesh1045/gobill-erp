// Usage: npm run migrate
const pool = require('../src/config/db');
const { runPendingMigrations } = require('../src/services/migrationRunner');

runPendingMigrations(pool)
    .then((executed) => {
        console.log(executed.length ? `Applied: ${executed.join(', ')}` : 'Database is already up to date.');
    })
    .catch((error) => {
        console.error('Migration failed:', error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
