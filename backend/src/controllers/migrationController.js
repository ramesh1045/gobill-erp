const pool = require('../config/db');
const { runPendingMigrations } = require('../services/migrationRunner');




exports.runMigrations = async (req, res) => {
    try {
        const executed = await runPendingMigrations(pool);

        res.json({
            message: executed.length
                ? 'Database migration completed successfully'
                : 'Database is already up to date',
            executed
        });
    } catch (err) {
        console.error('Migration error:', err);

        res.status(500).json({
            message: 'Migration failed',
            error: err.message
        });
    }
};


exports.getMigrationStatus = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                id,
                migration_name,
                version,
                executed_at
            FROM database_migrations
            ORDER BY version
        `);


        res.json({

            migrations:
                result.rows

        });

    } catch (err) {

        console.error(
            'Migration status error:',
            err
        );

        res.status(500).json({

            message:
                'Server error',

            error:
                err.message

        });

    }

};