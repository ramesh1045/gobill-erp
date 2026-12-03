const pool = require('../config/db');

// ======================================================
// CREATE REFERRAL
// ======================================================
const createReferral = async (req, res) => {
  try {
    const {
      dealer_id,
      full_name,
      email,
      phone,
      bank_name,
      account_number,
      ifsc_code,
      upi_id,
      customer_count = 0
    } = req.body;

    if (!dealer_id || !full_name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'dealer_id, full_name, email and phone are required'
      });
    }

    // Check dealer
    const dealerResult = await pool.query(
      `SELECT id, dealer_code, company_name
       FROM dealers
       WHERE id = $1`,
      [dealer_id]
    );

    if (dealerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Dealer not found'
      });
    }

    // Generate referral number
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM referrals`
    );

    const count = parseInt(countResult.rows[0].count) + 3300;

    const referral_number = `RF-${count}`;

    // Generate referral code from name
    const nameParts = full_name
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    let prefix = '';

    if (nameParts.length >= 2) {
      prefix =
        nameParts[0].substring(0, 2).toUpperCase() +
        nameParts[1].substring(0, 1).toUpperCase();
    } else {
      prefix = nameParts[0]
        .substring(0, 3)
        .toUpperCase();
    }

    const referral_code =
      `REF-${prefix}${String(count).slice(-2)}`;

    const result = await pool.query(
      `INSERT INTO referrals
      (
        dealer_id,
        referral_number,
        referral_code,
        full_name,
        email,
        phone,
        bank_name,
        account_number,
        ifsc_code,
        upi_id,
        total_commission,
        paid_commission,
        pending_commission,
        approved_commission,
        payout_status,
        is_active,
        customer_count
      )
      VALUES
      (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
        0,0,0,0,'Pending',true,$11
      )
      RETURNING *`,
      [
        dealer_id,
        referral_number,
        referral_code,
        full_name,
        email,
        phone,
        bank_name || null,
        account_number || null,
        ifsc_code || null,
        upi_id || null,
        customer_count
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Referral created successfully',
      referral: result.rows[0]
    });

  } catch (error) {
    console.error('Create referral error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// GET ALL REFERRALS - ADMIN
// ======================================================
const getAllReferrals = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        r.id,
        r.dealer_id,
        r.referral_number,
        r.referral_code,
        r.full_name,
        r.email,
        r.phone,
        r.total_commission,
        r.paid_commission,
        r.pending_commission,
        r.approved_commission,
        r.payout_status,
        r.is_active,
        r.customer_count,
        r.created_at,
        d.company_name AS dealer_name,
        d.dealer_code
       FROM referrals r
       LEFT JOIN dealers d
         ON d.id = r.dealer_id
       ORDER BY r.id DESC`
    );

    return res.json({
      success: true,
      message: 'Referrals fetched successfully',
      referrals: result.rows
    });

  } catch (error) {
    console.error('Get all referrals error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// GET DEALER REFERRALS
// ======================================================
const getDealerReferrals = async (req, res) => {
  try {
    const { dealerId } = req.params;

    const dealerResult = await pool.query(
      `SELECT id, dealer_code, company_name
       FROM dealers
       WHERE id = $1`,
      [dealerId]
    );

    if (dealerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Dealer not found'
      });
    }

    const result = await pool.query(
      `SELECT
        id,
        referral_number,
        referral_code,
        full_name,
        email,
        phone,
        customer_count,
        total_commission,
        paid_commission,
        pending_commission,
        approved_commission,
        payout_status,
        is_active,
        created_at
       FROM referrals
       WHERE dealer_id = $1
       ORDER BY id ASC`,
      [dealerId]
    );

    // Summary
    const summaryResult = await pool.query(
      `SELECT
        COUNT(*)::INTEGER AS total_referrals,
        COUNT(*) FILTER (
          WHERE is_active = true
        )::INTEGER AS active_referrals,
        COALESCE(SUM(customer_count), 0)::INTEGER
          AS referred_customers,
        COALESCE(SUM(total_commission), 0)
          AS referral_commission
       FROM referrals
       WHERE dealer_id = $1`,
      [dealerId]
    );

    const summary = summaryResult.rows[0];

    return res.json({
      success: true,
      message: 'Dealer referrals fetched successfully',

      dealer: {
        id: dealerResult.rows[0].id,
        dealer_code: dealerResult.rows[0].dealer_code,
        company_name: dealerResult.rows[0].company_name
      },

      summary: {
        total_referrals: Number(summary.total_referrals),
        active_referrals: Number(summary.active_referrals),
        referred_customers: Number(summary.referred_customers),
        referral_commission: Number(summary.referral_commission)
      },

      referrals: result.rows
    });

  } catch (error) {
    console.error('Get dealer referrals error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// GET REFERRAL BY ID
// ======================================================
const getReferralById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT
        r.*,
        d.company_name AS dealer_name,
        d.dealer_code
       FROM referrals r
       LEFT JOIN dealers d
         ON d.id = r.dealer_id
       WHERE r.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    return res.json({
      success: true,
      message: 'Referral fetched successfully',
      referral: result.rows[0]
    });

  } catch (error) {
    console.error('Get referral by id error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// UPDATE REFERRAL
// ======================================================
const updateReferral = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      full_name,
      email,
      phone,
      bank_name,
      account_number,
      ifsc_code,
      upi_id,
      customer_count
    } = req.body;

    const result = await pool.query(
      `UPDATE referrals
       SET
        full_name = $1,
        email = $2,
        phone = $3,
        bank_name = $4,
        account_number = $5,
        ifsc_code = $6,
        upi_id = $7,
        customer_count = $8
       WHERE id = $9
       RETURNING *`,
      [
        full_name,
        email,
        phone,
        bank_name,
        account_number,
        ifsc_code,
        upi_id,
        customer_count || 0,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    return res.json({
      success: true,
      message: 'Referral updated successfully',
      referral: result.rows[0]
    });

  } catch (error) {
    console.error('Update referral error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// DELETE REFERRAL
// ======================================================
const deleteReferral = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM referrals
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    return res.json({
      success: true,
      message: 'Referral deleted successfully',
      referral: result.rows[0]
    });

  } catch (error) {
    console.error('Delete referral error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// ACTIVATE / DEACTIVATE REFERRAL
// ======================================================
const toggleReferralStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE referrals
       SET is_active = NOT is_active
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    return res.json({
      success: true,
      message: result.rows[0].is_active
        ? 'Referral activated successfully'
        : 'Referral deactivated successfully',
      referral: result.rows[0]
    });

  } catch (error) {
    console.error('Toggle referral status error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// APPROVE COMMISSION
// ======================================================
const approveCommission = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount } = req.body;

    const commissionAmount = Number(amount);

    if (!commissionAmount || commissionAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid commission amount is required'
      });
    }

    const current = await pool.query(
      `SELECT
        pending_commission,
        approved_commission
       FROM referrals
       WHERE id = $1`,
      [id]
    );

    if (current.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    const pending =
      Number(current.rows[0].pending_commission || 0);

    const approved =
      Number(current.rows[0].approved_commission || 0);

    if (commissionAmount > pending) {
      return res.status(400).json({
        success: false,
        message: 'Amount exceeds pending commission'
      });
    }

    const newPending =
      pending - commissionAmount;

    const newApproved =
      approved + commissionAmount;

    const result = await pool.query(
      `UPDATE referrals
       SET
        approved_commission = $1,
        pending_commission = $2,
        payout_status = $3
       WHERE id = $4
       RETURNING *`,
      [
        newApproved,
        newPending,
        newPending === 0
          ? 'Approved'
          : 'Partial',
        id
      ]
    );

    return res.json({
      success: true,
      message: 'Commission approved successfully',
      referral: result.rows[0]
    });

  } catch (error) {
    console.error('Approve commission error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// ADD PAYOUT
// ======================================================
const addPayout = async (req, res) => {
  try {
    const {
      referral_id,
      amount,
      payout_method,
      transaction_ref,
      notes
    } = req.body;

    const payoutAmount = Number(amount);

    if (!referral_id || !payoutAmount || payoutAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'referral_id and valid amount are required'
      });
    }

    const referralResult = await pool.query(
      `SELECT
        id,
        approved_commission
       FROM referrals
       WHERE id = $1`,
      [referral_id]
    );

    if (referralResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    const approved =
      Number(
        referralResult.rows[0].approved_commission || 0
      );

    if (payoutAmount > approved) {
      return res.status(400).json({
        success: false,
        message: 'Payout amount exceeds approved commission'
      });
    }

    const payoutResult = await pool.query(
      `INSERT INTO payouts
      (
        referral_id,
        amount,
        payout_method,
        transaction_ref,
        notes
      )
      VALUES ($1,$2,$3,$4,$5)
      RETURNING *`,
      [
        referral_id,
        payoutAmount,
        payout_method,
        transaction_ref,
        notes
      ]
    );

    await pool.query(
      `UPDATE referrals
       SET
        paid_commission =
          paid_commission + $1,

        approved_commission =
          approved_commission - $1,

        payout_status =
          CASE
            WHEN approved_commission - $1 <= 0
            THEN 'Paid'
            ELSE 'Partial'
          END
       WHERE id = $2`,
      [
        payoutAmount,
        referral_id
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Payout added successfully',
      payout: payoutResult.rows[0]
    });

  } catch (error) {
    console.error('Add payout error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// PAYOUT HISTORY
// ======================================================
const getPayoutHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT *
       FROM payouts
       WHERE referral_id = $1
       ORDER BY paid_at DESC`,
      [id]
    );

    return res.json({
      success: true,
      message: 'Payout history fetched successfully',
      payouts: result.rows
    });

  } catch (error) {
    console.error('Get payout history error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// MONTHLY SUMMARY
// ======================================================
const getMonthlySummary = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT
        total_commission AS total_earned,
        approved_commission AS approved,
        paid_commission AS paid,
        pending_commission AS pending
       FROM referrals
       WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Referral not found'
      });
    }

    return res.json({
      success: true,
      message: 'Summary fetched successfully',
      summary: result.rows[0]
    });

  } catch (error) {
    console.error('Get monthly summary error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// EXPORTS
// ======================================================
module.exports = {
  createReferral,
  getAllReferrals,
  getDealerReferrals,
  getReferralById,
  updateReferral,
  deleteReferral,
  toggleReferralStatus,
  approveCommission,
  addPayout,
  getPayoutHistory,
  getMonthlySummary
};