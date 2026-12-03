const pool = require('../config/db');

const createDealer = async (req, res) => {
  try {
    const {
      company_name,
      owner_name,
      email,
      phone,
      gst_number,
      address,
      bank_name,
      account_number,
      ifsc_code,
      upi_id,
      commission_rate
    } = req.body;

    // Generate dealer code
    const countResult = await pool.query('SELECT COUNT(*) FROM dealers');
    const count = parseInt(countResult.rows[0].count) + 1;
    const dealer_code = `DLR-2026-${String(count).padStart(4, '0')}`;

    const result = await pool.query(
      `INSERT INTO dealers
      (dealer_code, company_name, owner_name, email, phone, gst_number, address,
       bank_name, account_number, ifsc_code, upi_id, commission_rate)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *`,
      [
        dealer_code, company_name, owner_name, email, phone, gst_number, address,
        bank_name, account_number, ifsc_code, upi_id, commission_rate
      ]
    );

    res.status(201).json({
      message: 'Dealer created successfully',
      dealer: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getAllDealers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM dealers ORDER BY id DESC'
    );

    res.json({
      message: 'Dealers fetched successfully',
      dealers: result.rows
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getDealerById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM dealers WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Dealer not found' });
    }

    res.json({
      message: 'Dealer fetched successfully',
      dealer: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateDealer = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      company_name,
      owner_name,
      email,
      phone,
      gst_number,
      address,
      bank_name,
      account_number,
      ifsc_code,
      upi_id,
      commission_rate
    } = req.body;

    const result = await pool.query(
      `UPDATE dealers
       SET company_name = $1,
           owner_name = $2,
           email = $3,
           phone = $4,
           gst_number = $5,
           address = $6,
           bank_name = $7,
           account_number = $8,
           ifsc_code = $9,
           upi_id = $10,
           commission_rate = $11
       WHERE id = $12
       RETURNING *`,
      [
        company_name, owner_name, email, phone, gst_number, address,
        bank_name, account_number, ifsc_code, upi_id, commission_rate, id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Dealer not found' });
    }

    res.json({
      message: 'Dealer updated successfully',
      dealer: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteDealer = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM dealers WHERE id = $1 RETURNING id, dealer_code, company_name, email',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Dealer not found' });
    }

    res.json({
      message: 'Dealer deleted successfully',
      dealer: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const toggleDealerStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE dealers
       SET is_active = NOT is_active
       WHERE id = $1
       RETURNING id, dealer_code, company_name, email, is_active`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Dealer not found' });
    }

    res.json({
      message: result.rows[0].is_active
        ? 'Dealer activated successfully'
        : 'Dealer deactivated successfully',
      dealer: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createDealer, getAllDealers, getDealerById, updateDealer, deleteDealer, toggleDealerStatus };