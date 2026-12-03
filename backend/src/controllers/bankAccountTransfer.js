const pool = require('../config/db');

exports.getBankAccounts = async (req, res) => {
  try {
    const { search, beneficiary_type, branch, kyc_status, verification } = req.query;

    let sql = `
      SELECT id, account_holder_name, beneficiary_type, account_number,
      bank_name, ifsc_code, branch, upi_id, mobile, email, city,
      pan_number, kyc_status, verification_status
      FROM bank_accounts WHERE 1=1
    `;

    const values = [];

    if (search) {
      values.push(`%${search}%`);
      sql += ` AND (
        account_holder_name ILIKE $${values.length}
        OR bank_name ILIKE $${values.length}
        OR ifsc_code ILIKE $${values.length}
        OR upi_id ILIKE $${values.length}
      )`;
    }

    if (beneficiary_type) {
      values.push(beneficiary_type);
      sql += ` AND beneficiary_type = $${values.length}`;
    }

    if (branch) {
      values.push(branch);
      sql += ` AND branch = $${values.length}`;
    }

    if (kyc_status) {
      values.push(kyc_status);
      sql += ` AND kyc_status = $${values.length}`;
    }

    if (verification) {
      values.push(verification);
      sql += ` AND verification_status = $${values.length}`;
    }

    sql += ` ORDER BY id DESC`;

    const result = await pool.query(sql, values);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createBankAccount = async (req, res) => {
  try {
    const {
      account_holder_name,
      beneficiary_type,
      account_number,
      bank_name,
      ifsc_code,
      branch,
      upi_id,
      mobile,
      email,
      city,
      pan_number
    } = req.body;

    if (
      !account_holder_name ||
      !beneficiary_type ||
      !account_number ||
      !bank_name ||
      !ifsc_code ||
      !branch
    ) {
      return res.status(400).json({
        message: 'Required fields are missing'
      });
    }

    const result = await pool.query(
      `INSERT INTO bank_accounts
      (
        account_holder_name,
        beneficiary_type,
        account_number,
        bank_name,
        ifsc_code,
        branch,
        upi_id,
        mobile,
        email,
        city,
        pan_number
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *`,
      [
        account_holder_name,
        beneficiary_type,
        account_number,
        bank_name,
        ifsc_code,
        branch,
        upi_id || null,
        mobile || null,
        email || null,
        city || null,
        pan_number || null
      ]
    );

    res.status(201).json({
      message: 'Bank account created successfully',
      account: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBankAccount = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      account_holder_name,
      beneficiary_type,
      account_number,
      bank_name,
      ifsc_code,
      branch,
      upi_id,
      mobile,
      email,
      city,
      pan_number
    } = req.body;

    const result = await pool.query(
      `UPDATE bank_accounts
       SET
       account_holder_name=$1,
       beneficiary_type=$2,
       account_number=$3,
       bank_name=$4,
       ifsc_code=$5,
       branch=$6,
       upi_id=$7,
       mobile=$8,
       email=$9,
       city=$10,
       pan_number=$11
       WHERE id=$12
       RETURNING *`,
      [
        account_holder_name,
        beneficiary_type,
        account_number,
        bank_name,
        ifsc_code,
        branch,
        upi_id || null,
        mobile || null,
        email || null,
        city || null,
        pan_number || null,
        id
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Bank account not found' });
    }

    res.json({
      message: 'Bank account updated successfully',
      account: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.verifyKyc = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE bank_accounts
       SET kyc_status='Verified',
           verification_status='Verified'
       WHERE id=$1
       RETURNING *`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Bank account not found' });
    }

    res.json({
      message: 'KYC verified successfully',
      account: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getTransfers = async (req, res) => {
  try {
    const { search, status, beneficiary_type, branch, mode, from, to } = req.query;

    let sql = `SELECT * FROM bank_transfers WHERE 1=1`;
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      sql += ` AND (
        transaction_id ILIKE $${values.length}
        OR beneficiary ILIKE $${values.length}
        OR reference ILIKE $${values.length}
      )`;
    }

    if (status) {
      values.push(status);
      sql += ` AND status=$${values.length}`;
    }

    if (beneficiary_type) {
      values.push(beneficiary_type);
      sql += ` AND beneficiary_type=$${values.length}`;
    }

    if (branch) {
      values.push(branch);
      sql += ` AND branch=$${values.length}`;
    }

    if (mode) {
      values.push(mode);
      sql += ` AND mode=$${values.length}`;
    }

    if (from) {
      values.push(from);
      sql += ` AND initiated >= $${values.length}`;
    }

    if (to) {
      values.push(to);
      sql += ` AND initiated <= $${values.length}`;
    }

    sql += ` ORDER BY id DESC`;

    const result = await pool.query(sql, values);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.markTransferComplete = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE bank_transfers
       SET status='Successful',
           completed=CURRENT_DATE
       WHERE id=$1
       RETURNING *`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Transfer not found' });
    }

    res.json({
      message: 'Transfer completed successfully',
      transfer: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPayouts = async (req, res) => {
  try {
    const { search, status, beneficiary_type, branch, from, to } = req.query;

    let sql = `SELECT * FROM bank_payouts WHERE 1=1`;
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      sql += ` AND (
        payout_id ILIKE $${values.length}
        OR beneficiary ILIKE $${values.length}
        OR payment_reference ILIKE $${values.length}
      )`;
    }

    if (status) {
      values.push(status);
      sql += ` AND status=$${values.length}`;
    }

    if (beneficiary_type) {
      values.push(beneficiary_type);
      sql += ` AND beneficiary_type=$${values.length}`;
    }

    if (branch) {
      values.push(branch);
      sql += ` AND branch=$${values.length}`;
    }

    if (from) {
      values.push(from);
      sql += ` AND requested >= $${values.length}`;
    }

    if (to) {
      values.push(to);
      sql += ` AND requested <= $${values.length}`;
    }

    sql += ` ORDER BY id DESC`;

    const result = await pool.query(sql, values);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updatePayoutStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, payment_reference } = req.body;

    const result = await pool.query(
      `UPDATE bank_payouts
       SET status=$1,
           payment_reference=$2
       WHERE id=$3
       RETURNING *`,
      [status, payment_reference || null, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Payout not found' });
    }

    res.json({
      message: 'Payout updated successfully',
      payout: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBeneficiaries = async (req, res) => {
  try {
    const { search, beneficiary_type, branch } = req.query;

    let sql = `SELECT * FROM bank_beneficiaries WHERE 1=1`;
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      sql += ` AND (
        beneficiary ILIKE $${values.length}
        OR mobile ILIKE $${values.length}
        OR branch ILIKE $${values.length}
      )`;
    }

    if (beneficiary_type) {
      values.push(beneficiary_type);
      sql += ` AND beneficiary_type=$${values.length}`;
    }

    if (branch) {
      values.push(branch);
      sql += ` AND branch=$${values.length}`;
    }

    sql += ` ORDER BY id DESC`;

    const result = await pool.query(sql, values);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSummary = async (req, res) => {
  try {
    const accounts = await pool.query(`
      SELECT
      COUNT(*) AS total_bank_accounts,
      COUNT(*) FILTER (WHERE verification_status='Verified') AS verified_accounts,
      COUNT(*) FILTER (WHERE verification_status='Pending') AS pending_verification
      FROM bank_accounts
    `);

    const transfers = await pool.query(`
      SELECT
      COUNT(*) AS total_transfers,
      COUNT(*) FILTER (WHERE status='Successful') AS successful_transfers,
      COUNT(*) FILTER (WHERE status='Failed') AS failed_transfers,
      COUNT(*) FILTER (WHERE status='Pending') AS pending_transfers
      FROM bank_transfers
    `);

    const payout = await pool.query(`
      SELECT COALESCE(SUM(amount),0) AS total_payout_amount
      FROM bank_payouts
    `);

    const payouts = await pool.query(`
      SELECT
      COUNT(*) FILTER (WHERE status='Pending') AS pending_payouts,
      COUNT(*) FILTER (WHERE status='Approved') AS approved_payouts,
      COUNT(*) FILTER (WHERE status='Paid') AS paid_payouts,
      COUNT(*) FILTER (WHERE status='Failed') AS failed_payouts,
      COALESCE(SUM(amount) FILTER (WHERE status='Pending'),0) AS pending_amount,
      COALESCE(SUM(amount) FILTER (WHERE status='Approved'),0) AS approved_amount,
      COALESCE(SUM(amount) FILTER (WHERE status='Paid'),0) AS paid_amount,
      COALESCE(SUM(amount) FILTER (WHERE status='Failed'),0) AS failed_amount
      FROM bank_payouts
    `);

    res.json({
      accounts: accounts.rows[0],
      transfers: transfers.rows[0],
      payout: payout.rows[0],
      payouts: payouts.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};