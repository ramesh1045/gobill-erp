module.exports = {
    name: '004_create_audit_logs',
    version: 4,

    up: async (client) => {

        await client.query(`
            CREATE TABLE IF NOT EXISTS audit_logs (
                id SERIAL PRIMARY KEY,

                user_id INTEGER,
                user_name VARCHAR(150),

                action_type VARCHAR(50) NOT NULL,
                module_name VARCHAR(100),

                record_id INTEGER,

                description TEXT,

                old_data JSONB,
                new_data JSONB,

                ip_address VARCHAR(100),
                user_agent TEXT,

                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_audit_logs_action_type
            ON audit_logs(action_type);
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_audit_logs_module_name
            ON audit_logs(module_name);
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
            ON audit_logs(created_at);
        `);
    }
};