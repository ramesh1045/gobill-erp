// Authentication (full_name/email/password/role) and the User Management
// screen (employee_id/login_id/department/...) share the `users` table.
// This adds the management columns so both work on the same rows.
module.exports = {
    name: '009_users_management_columns',
    version: 9,

    up: async (client) => {
        await client.query(`
            ALTER TABLE users
                ADD COLUMN IF NOT EXISTS employee_id VARCHAR(50),
                ADD COLUMN IF NOT EXISTS user_name VARCHAR(150),
                ADD COLUMN IF NOT EXISTS login_id VARCHAR(100),
                ADD COLUMN IF NOT EXISTS department VARCHAR(100),
                ADD COLUMN IF NOT EXISTS mobile VARCHAR(20),
                ADD COLUMN IF NOT EXISTS branch_name VARCHAR(150),
                ADD COLUMN IF NOT EXISTS profile_photo_url TEXT,
                ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Active';
        `);

        await client.query(`
            UPDATE users
               SET user_name = COALESCE(user_name, full_name),
                   login_id = COALESCE(login_id, email),
                   status = COALESCE(status, CASE WHEN is_active THEN 'Active' ELSE 'Inactive' END);
        `);

        await client.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS users_login_id_key ON users (login_id);
        `);
    },
};
