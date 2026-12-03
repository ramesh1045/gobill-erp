const pool = require('../config/db');

// Columns that are safe to send to the client (never the password hash).
const PUBLIC_COLUMNS = `id, full_name, email, role, is_active, status,
  user_name, login_id, mobile, profile_photo_url, created_at`;

/** Public sign-up: stays Pending until an Admin approves it (signupController). */
const createUser = async (full_name, email, password, role) => {
  const query = `
    INSERT INTO users (full_name, email, password, role, is_active, status)
    VALUES ($1, $2, $3, $4, false, 'Pending')
    RETURNING id, full_name, email, role, created_at
  `;

  const values = [full_name, email, password, role];
  const result = await pool.query(query, values);
  return result.rows[0];
};

const findUserByEmail = async (email) => {
  const result = await pool.query('SELECT * FROM users WHERE lower(email) = lower($1)', [email]);
  return result.rows[0];
};

/** Sign-in lookup: matches email or login_id, case-insensitive. Includes the password hash. */
const findUserForLogin = async (identifier) => {
  const result = await pool.query(
    `SELECT * FROM users
      WHERE lower(email) = lower($1) OR lower(login_id) = lower($1)
      ORDER BY id
      LIMIT 1`,
    [identifier]
  );
  return result.rows[0];
};

const findUserById = async (id) => {
  const result = await pool.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);
  return result.rows[0];
};

const findPasswordHashById = async (id) => {
  const result = await pool.query('SELECT password FROM users WHERE id = $1', [id]);
  return result.rows[0]?.password;
};

const updatePassword = async (id, hashedPassword) => {
  await pool.query('UPDATE users SET password = $2 WHERE id = $1', [id, hashedPassword]);
};

/** Updates the signed-in user's own profile. Only the listed fields can change. */
const updateOwnProfile = async (id, { full_name, user_name, mobile, profile_photo_url }) => {
  const result = await pool.query(
    `UPDATE users
        SET full_name = COALESCE($2, full_name),
            user_name = COALESCE($3, user_name),
            mobile = COALESCE($4, mobile),
            profile_photo_url = COALESCE($5, profile_photo_url)
      WHERE id = $1
      RETURNING ${PUBLIC_COLUMNS}`,
    [id, full_name ?? null, user_name ?? null, mobile ?? null, profile_photo_url ?? null]
  );
  return result.rows[0];
};

/** True when the account may sign in (activation approved and not disabled). */
const isAccountActive = (user) =>
  user.is_active !== false && (user.status == null || user.status === 'Active');

module.exports = {
  createUser,
  findUserByEmail,
  findUserForLogin,
  findUserById,
  findPasswordHashById,
  updatePassword,
  updateOwnProfile,
  isAccountActive,
};
