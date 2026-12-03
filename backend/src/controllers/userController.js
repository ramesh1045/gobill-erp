const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// Sign-in is by email (see authController.login), so every account needs one,
// and passwords are always stored as bcrypt hashes.
const MIN_PASSWORD_LENGTH = 8;
const hashPassword = (plain) => bcrypt.hash(plain, 12);

exports.getUsers = async (req, res) => {
  try {
    const { search, role, branch_name, status } = req.query;

    let sql = `
      SELECT
        u.id,
        u.employee_id,
        u.user_name,
        u.login_id,
        u.role,
        u.department,
        u.mobile,
        u.email,
        u.branch_name,
        u.profile_photo_url,
        u.status
      FROM users u
      WHERE 1=1
    `;

    const values = [];

    if (search) {
      values.push(`%${search}%`);
      sql += ` AND (
        u.user_name ILIKE $${values.length}
        OR u.employee_id ILIKE $${values.length}
        OR u.login_id ILIKE $${values.length}
      )`;
    }

    if (role) {
      values.push(role);
      sql += ` AND u.role = $${values.length}`;
    }

    if (branch_name) {
      values.push(branch_name);
      sql += ` AND u.branch_name = $${values.length}`;
    }

    if (status) {
      values.push(status);
      sql += ` AND u.status = $${values.length}`;
    }

    sql += ` ORDER BY u.id DESC`;

    const result = await pool.query(sql, values);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.getBranches = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT branch_name
      FROM branches
      ORDER BY branch_name ASC
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.createUser = async (req, res) => {
  try {
    const {
      employee_id,
      user_name,
      login_id,
      password,
      role,
      department,
      mobile,
      email,
      branch_name,
      profile_photo_url,
      status
    } = req.body;

    if (!user_name || !login_id || !email || !password || !role || !status) {
      return res.status(400).json({
        message: 'User Name, Login ID, Email, Password, Role and Status are required'
      });
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        message: `Password must contain at least ${MIN_PASSWORD_LENGTH} characters`
      });
    }

    const existing = await pool.query(
      `SELECT id FROM users WHERE login_id = $1 OR LOWER(email) = LOWER($2)`,
      [login_id, email]
    );

    if (existing.rows.length) {
      return res.status(409).json({
        message: 'Login ID or email already exists'
      });
    }

    const result = await pool.query(
      `INSERT INTO users
      (
        full_name,
        employee_id,
        user_name,
        login_id,
        password,
        role,
        department,
        mobile,
        email,
        branch_name,
        profile_photo_url,
        status
      )
      VALUES
      ($2,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING
        id,
        employee_id,
        user_name,
        login_id,
        role,
        department,
        mobile,
        email,
        branch_name,
        profile_photo_url,
        status`,
      [
        employee_id || null,
        user_name,
        login_id,
        await hashPassword(password),
        role,
        department || null,
        mobile || null,
        email || null,
        branch_name || null,
        profile_photo_url || null,
        status
      ]
    );

    res.status(201).json({
      message: 'User created successfully',
      user: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      employee_id,
      user_name,
      login_id,
      password,
      role,
      department,
      mobile,
      email,
      branch_name,
      profile_photo_url,
      status
    } = req.body;

    if (!user_name || !login_id || !email || !role || !status) {
      return res.status(400).json({
        message: 'User Name, Login ID, Email, Role and Status are required'
      });
    }

    let result;

    if (password) {
      if (password.length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({
          message: `Password must contain at least ${MIN_PASSWORD_LENGTH} characters`
        });
      }

      result = await pool.query(
        `UPDATE users
         SET
           employee_id = $1,
           user_name = $2,
           full_name = $2,
           login_id = $3,
           password = $4,
           role = $5,
           department = $6,
           mobile = $7,
           email = $8,
           branch_name = $9,
           profile_photo_url = $10,
           status = $11
         WHERE id = $12
         RETURNING
           id,
           employee_id,
           user_name,
           login_id,
           role,
           department,
           mobile,
           email,
           branch_name,
           profile_photo_url,
           status`,
        [
          employee_id || null,
          user_name,
          login_id,
          await hashPassword(password),
          role,
          department || null,
          mobile || null,
          email || null,
          branch_name || null,
          profile_photo_url || null,
          status,
          id
        ]
      );
    } else {
      result = await pool.query(
        `UPDATE users
         SET
           employee_id = $1,
           user_name = $2,
           full_name = $2,
           login_id = $3,
           role = $4,
           department = $5,
           mobile = $6,
           email = $7,
           branch_name = $8,
           profile_photo_url = $9,
           status = $10
         WHERE id = $11
         RETURNING
           id,
           employee_id,
           user_name,
           login_id,
           role,
           department,
           mobile,
           email,
           branch_name,
           profile_photo_url,
           status`,
        [
          employee_id || null,
          user_name,
          login_id,
          role,
          department || null,
          mobile || null,
          email || null,
          branch_name || null,
          profile_photo_url || null,
          status,
          id
        ]
      );
    }

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json({
      message: 'User updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM users
       WHERE id = $1
       RETURNING id`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json({
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};