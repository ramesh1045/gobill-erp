// The Audit Logs screen reads columns (action, module, role, status, ...)
// that 004 never created. This adds them so reads and writes use one table.
module.exports = {
    name: '008_audit_logs_extended_columns',
    version: 8,

    up: async (client) => {
        await client.query(`
            ALTER TABLE audit_logs
                ADD COLUMN IF NOT EXISTS log_id VARCHAR(40),
                ADD COLUMN IF NOT EXISTS user_email VARCHAR(150),
                ADD COLUMN IF NOT EXISTS role VARCHAR(50),
                ADD COLUMN IF NOT EXISTS action VARCHAR(50),
                ADD COLUMN IF NOT EXISTS module VARCHAR(100),
                ADD COLUMN IF NOT EXISTS device_hash VARCHAR(128),
                ADD COLUMN IF NOT EXISTS branch VARCHAR(100),
                ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'Success';
        `);

        await client.query(`
            UPDATE audit_logs
               SET action = COALESCE(action, action_type),
                   module = COALESCE(module, module_name),
                   log_id = COALESCE(log_id, 'LOG-' || LPAD(id::text, 6, '0'))
             WHERE action IS NULL OR module IS NULL OR log_id IS NULL;
        `);
    },
};
