module.exports = {
    name: '005_create_backup_logs',
    version: 5,

    up: async (client) => {

        await client.query(`
            CREATE TABLE IF NOT EXISTS backup_logs (
                id SERIAL PRIMARY KEY,

                backup_type VARCHAR(30) NOT NULL,

                file_name VARCHAR(255),

                file_path TEXT,

                file_size BIGINT,

                status VARCHAR(30) DEFAULT 'Completed',

                created_by INTEGER,

                created_by_name VARCHAR(150),

                error_message TEXT,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_backup_logs_created_at
            ON backup_logs(created_at);
        `);
    }
};