const pool = require("../config/db");

// =====================================================
// GET ALL PAYOUTS
// GET /api/payouts
// =====================================================
const getAllPayouts = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        payout_id,
        dealer_id,
        amount,
        payment_method,
        payment_reference,
        payout_status,
        transfer_status,
        payout_date,
        notes,
        created_at,
        updated_at
      FROM payouts
      ORDER BY created_at DESC
    `);

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });

  } catch (error) {
    console.error("Get all payouts error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch payouts",
      error: error.message
    });
  }
};


// =====================================================
// GET PAYOUT BY ID
// GET /api/payouts/:id
// =====================================================
const getPayoutById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT
        id,
        payout_id,
        dealer_id,
        amount,
        payment_method,
        payment_reference,
        payout_status,
        transfer_status,
        payout_date,
        notes,
        created_at,
        updated_at
      FROM payouts
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payout not found"
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Get payout by ID error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch payout",
      error: error.message
    });
  }
};


// =====================================================
// GET PAYOUTS BY DEALER
// GET /api/payouts/dealer/:dealer_id
// =====================================================
const getPayoutsByDealer = async (req, res) => {
  try {
    const { dealer_id } = req.params;

    const result = await pool.query(`
      SELECT
        id,
        payout_id,
        dealer_id,
        amount,
        payment_method,
        payment_reference,
        payout_status,
        transfer_status,
        payout_date,
        notes,
        created_at,
        updated_at
      FROM payouts
      WHERE dealer_id = $1
      ORDER BY created_at DESC
    `, [dealer_id]);

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });

  } catch (error) {
    console.error("Get dealer payouts error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dealer payouts",
      error: error.message
    });
  }
};


// =====================================================
// GET PAYOUT SUMMARY
// GET /api/payouts/summary
// =====================================================
const getPayoutSummary = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(
          SUM(
            CASE
              WHEN payout_status = 'Pending'
              THEN amount
              ELSE 0
            END
          ),
          0
        ) AS pending_payout,

        COALESCE(
          SUM(
            CASE
              WHEN payout_status = 'Paid'
              THEN amount
              ELSE 0
            END
          ),
          0
        ) AS total_paid,

        COALESCE(
          SUM(
            CASE
              WHEN payout_status = 'Approved'
              THEN amount
              ELSE 0
            END
          ),
          0
        ) AS awaiting_approval,

        COALESCE(
          (
            SELECT amount
            FROM payouts
            WHERE payout_status = 'Paid'
            ORDER BY payout_date DESC NULLS LAST, id DESC
            LIMIT 1
          ),
          0
        ) AS last_payout

      FROM payouts
    `);

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Get payout summary error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch payout summary",
      error: error.message
    });
  }
};
// =====================================================
// CREATE PAYOUT
// POST /api/payouts
// =====================================================
const createPayout = async (req, res) => {
  try {
    const {
      payout_id,
      dealer_id,
      amount,
      payment_method,
      payment_reference,
      payout_status,
      transfer_status,
      payout_date,
      notes
    } = req.body;

    if (!amount) {
      return res.status(400).json({
        success: false,
        message: "Amount is required"
      });
    }

    const result = await pool.query(`
      INSERT INTO payouts (
        payout_id,
        dealer_id,
        amount,
        payment_method,
        payment_reference,
        payout_status,
        transfer_status,
        payout_date,
        notes,
        created_at,
        updated_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        $9,
        NOW(),
        NOW()
      )
      RETURNING *
    `, [
      payout_id || null,
      dealer_id || null,
      amount,
      payment_method || null,
      payment_reference || null,
      payout_status || "Pending",
      transfer_status || "Not Initiated",
      payout_date || null,
      notes || null
    ]);

    res.status(201).json({
      success: true,
      message: "Payout created successfully",
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Create payout error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create payout",
      error: error.message
    });
  }
};


// =====================================================
// UPDATE PAYOUT
// PUT /api/payouts/:id
// =====================================================
const updatePayout = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      payout_id,
      dealer_id,
      amount,
      payment_method,
      payment_reference,
      payout_status,
      transfer_status,
      payout_date,
      notes
    } = req.body;

    const result = await pool.query(`
      UPDATE payouts
      SET
        payout_id = COALESCE($1, payout_id),
        dealer_id = COALESCE($2, dealer_id),
        amount = COALESCE($3, amount),
        payment_method = COALESCE($4, payment_method),
        payment_reference = COALESCE($5, payment_reference),
        payout_status = COALESCE($6, payout_status),
        transfer_status = COALESCE($7, transfer_status),
        payout_date = COALESCE($8, payout_date),
        notes = COALESCE($9, notes),
        updated_at = NOW()
      WHERE id = $10
      RETURNING *
    `, [
      payout_id,
      dealer_id,
      amount,
      payment_method,
      payment_reference,
      payout_status,
      transfer_status,
      payout_date,
      notes,
      id
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payout not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Payout updated successfully",
      data: result.rows[0]
    });

  } catch (error) {
    console.error("Update payout error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update payout",
      error: error.message
    });
  }
};


// =====================================================
// EXPORTS
// =====================================================
module.exports = {
  getAllPayouts,
  getPayoutById,
  getPayoutsByDealer,
  getPayoutSummary,
  createPayout,
  updatePayout
};