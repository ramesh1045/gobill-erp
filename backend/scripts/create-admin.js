// Creates (or promotes) the first Admin account. Public sign-up only ever
// creates role "User", so use this once per environment.
//
// Usage: npm run create-admin -- "Full Name" admin@company.com "StrongPass@123"
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

const [fullName, email, password] = process.argv.slice(2);

const main = async () => {
    if (!fullName || !email || !password) {
        throw new Error('Usage: npm run create-admin -- "Full Name" email password');
    }
    if (password.length < 8) throw new Error('Password must be at least 8 characters');

    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
        `INSERT INTO users (full_name, email, password, role, is_active)
         VALUES ($1, LOWER($2), $3, 'Admin', true)
         ON CONFLICT (email) DO UPDATE SET role = 'Admin', password = EXCLUDED.password, is_active = true
         RETURNING id, email, role`,
        [fullName, email, hash]
    );
    console.log(`Admin ready: #${rows[0].id} ${rows[0].email}`);
};

main()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
