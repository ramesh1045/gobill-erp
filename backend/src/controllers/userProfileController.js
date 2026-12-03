const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// Same rule as registration and POST /api/auth/change-password.
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

exports.getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, user_name, login_id, email, mobile, role
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { user_name, email, mobile, current_password, new_password } = req.body;

    if (!user_name || !email || !mobile) {
      return res.status(400).json({
        message: 'Full name, Email address and Phone are required'
      });
    }

    const user = await pool.query(
      `SELECT id, password
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (!user.rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    // The email is also the sign-in name, so it must stay unique.
    const taken = await pool.query(
      'SELECT 1 FROM users WHERE lower(email) = lower($1) AND id <> $2',
      [email, req.user.id]
    );
    if (taken.rowCount) {
      return res.status(409).json({ message: 'Email address is already in use' });
    }

    let passwordHash = user.rows[0].password;

    if (new_password) {
      if (!current_password) {
        return res.status(400).json({
          message: 'Current password is required'
        });
      }

      if (!(await bcrypt.compare(current_password, passwordHash))) {
        return res.status(400).json({
          message: 'Current password is incorrect'
        });
      }

      if (!STRONG_PASSWORD.test(new_password)) {
        return res.status(400).json({
          message: 'Password must contain uppercase, lowercase, number, special character and be at least 8 characters'
        });
      }

      passwordHash = await bcrypt.hash(new_password, 12);
    }

    const result = await pool.query(
      `UPDATE users
       SET user_name = $1,
           email = $2,
           mobile = $3,
           password = $4
       WHERE id = $5
       RETURNING id, user_name, login_id, email, mobile, role`,
      [user_name, email, mobile, passwordHash, req.user.id]
    );

    res.json({
      message: 'Profile updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
