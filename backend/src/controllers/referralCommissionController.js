const pool = require('../config/db');

const {
  calculateReferralCommission
} = require('../services/referralCommissionService');


// ======================================================
// CALCULATE REFERRAL COMMISSION
// ======================================================

const calculateCommission = async (req, res) => {
  try {

    const {
      referrerId,
      customerId,
      addonId,
      eventType,
      amount
    } = req.body;


    if (!referrerId || !eventType) {
      return res.status(400).json({
        success: false,
        message: 'referrerId and eventType are required'
      });
    }


    const result =
      await calculateReferralCommission(
        referrerId,
        customerId,
        addonId,
        eventType,
        amount || 0
      );


    return res.status(200).json({
      success: true,
      message: 'Referral commission calculated successfully',
      commission: result
    });

  } catch (error) {

    console.error(
      'Referral commission error:',
      error
    );

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// ======================================================
// GET COMMISSION DASHBOARD
// ======================================================

const getCommissionDashboard = async (req, res) => {

  try {

    const { referrerId } = req.params;


    if (!referrerId) {
      return res.status(400).json({
        success: false,
        message: 'referrerId is required'
      });
    }


    // ==================================================
    // TOTAL EARNINGS
    // ==================================================

    const totalResult = await pool.query(
      `
      SELECT
        COALESCE(
          SUM(commission_amount),
          0
        ) AS total_earnings,

        COALESCE(
          SUM(
            CASE
              WHEN LOWER(status) = 'pending'
              THEN commission_amount
              ELSE 0
            END
          ),
          0
        ) AS pending,

        COALESCE(
          SUM(
            CASE
              WHEN LOWER(status) = 'approved'
              THEN commission_amount
              ELSE 0
            END
          ),
          0
        ) AS approved,

        COALESCE(
          SUM(
            CASE
              WHEN LOWER(status) = 'paid'
              THEN commission_amount
              ELSE 0
            END
          ),
          0
        ) AS paid

      FROM referral_commissions
      WHERE referrer_id = $1
      `,
      [referrerId]
    );


    const summary = totalResult.rows[0];


    // ==================================================
    // PROFILE
    // ==================================================

    const profileResult = await pool.query(
      `
      SELECT
        referral_code,
        full_name,
        commission_rate,
        account_status
      FROM referral_profiles
      WHERE id = $1
      `,
      [referrerId]
    );


    const profile =
      profileResult.rows.length > 0
        ? profileResult.rows[0]
        : null;


    return res.status(200).json({

      success: true,

      message:
        'Referral commission dashboard fetched successfully',

      summary: {
        totalEarnings:
          Number(summary.total_earnings),

        pending:
          Number(summary.pending),

        approved:
          Number(summary.approved),

        paid:
          Number(summary.paid)
      },

      referral: profile
        ? {
            referralCode:
              profile.referral_code,

            fullName:
              profile.full_name,

            commissionRate:
              Number(profile.commission_rate),

            accountStatus:
              profile.account_status
          }
        : null

    });

  } catch (error) {

    console.error(
      'Commission dashboard error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// GET COMMISSION LIST
// ======================================================

const getCommissionStatus = async (req, res) => {

  try {

    const { referrerId } = req.params;

    const {
      search,
      status,
      customer,
      fromDate,
      toDate
    } = req.query;


    if (!referrerId) {
      return res.status(400).json({
        success: false,
        message: 'referrerId is required'
      });
    }


    const values = [referrerId];

    let where = `
      WHERE referrer_id = $1
    `;


    // ==================================================
    // SEARCH
    // ==================================================

    if (search) {

      values.push(`%${search}%`);

      where += `
        AND (
          reference ILIKE $${values.length}
          OR commission_reference ILIKE $${values.length}
          OR customer_name ILIKE $${values.length}
        )
      `;
    }


    // ==================================================
    // STATUS FILTER
    // ==================================================

    if (status) {

      values.push(status);

      where += `
        AND LOWER(status) = LOWER($${values.length})
      `;
    }


    // ==================================================
    // CUSTOMER FILTER
    // ==================================================

    if (customer) {

      values.push(`%${customer}%`);

      where += `
        AND customer_name ILIKE $${values.length}
      `;
    }


    // ==================================================
    // FROM DATE
    // ==================================================

    if (fromDate) {

      values.push(fromDate);

      where += `
        AND commission_date >= $${values.length}
      `;
    }


    // ==================================================
    // TO DATE
    // ==================================================

    if (toDate) {

      values.push(toDate);

      where += `
        AND commission_date <= $${values.length}
      `;
    }


    // ==================================================
    // GET DATA
    // ==================================================

    const result = await pool.query(
      `
      SELECT
        id,
        reference,
        commission_reference,
        customer_id,
        customer_name,
        transaction_amount,
        commission_rate,
        commission_amount,
        commission_date,
        status

      FROM referral_commissions

      ${where}

      ORDER BY commission_date DESC, id DESC
      `,
      values
    );


    const commissions =
      result.rows.map(row => ({
        id: row.id,

        reference:
          row.reference,

        commissionReference:
          row.commission_reference,

        customerId:
          row.customer_id,

        customer:
          row.customer_name,

        transaction:
          Number(row.transaction_amount),

        rate:
          Number(row.commission_rate),

        commission:
          Number(row.commission_amount),

        date:
          row.commission_date,

        status:
          row.status
      }));


    return res.status(200).json({

      success: true,

      message:
        'Referral commission records fetched successfully',

      count:
        commissions.length,

      commissions

    });

  } catch (error) {

    console.error(
      'Get commission status error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// GET SINGLE COMMISSION
// ======================================================

const getCommissionById = async (req, res) => {

  try {

    const { id } = req.params;


    const result = await pool.query(
      `
      SELECT
        id,
        referrer_id,
        reference,
        commission_reference,
        customer_id,
        customer_name,
        transaction_amount,
        commission_rate,
        commission_amount,
        commission_date,
        status,
        created_at,
        updated_at
      FROM referral_commissions
      WHERE id = $1
      `,
      [id]
    );


    if (result.rows.length === 0) {

      return res.status(404).json({
        success: false,
        message: 'Commission record not found'
      });
    }


    const row = result.rows[0];


    return res.status(200).json({

      success: true,

      message:
        'Commission details fetched successfully',

      commission: {

        id:
          row.id,

        referrerId:
          row.referrer_id,

        reference:
          row.reference,

        commissionReference:
          row.commission_reference,

        customerId:
          row.customer_id,

        customer:
          row.customer_name,

        transaction:
          Number(row.transaction_amount),

        rate:
          Number(row.commission_rate),

        commission:
          Number(row.commission_amount),

        date:
          row.commission_date,

        status:
          row.status,

        createdAt:
          row.created_at,

        updatedAt:
          row.updated_at
      }

    });

  } catch (error) {

    console.error(
      'Get commission details error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// GET PAYOUT HISTORY
// ======================================================

const getPayoutHistory = async (req, res) => {

  try {

    const { referrerId } = req.params;


    if (!referrerId) {
      return res.status(400).json({
        success: false,
        message: 'referrerId is required'
      });
    }


    const result = await pool.query(
      `
      SELECT
        id,
        payout_reference,
        amount,
        requested_at,
        processed_at,
        method,
        status

      FROM referral_payouts

      WHERE referrer_id = $1

      ORDER BY requested_at DESC, id DESC
      `,
      [referrerId]
    );


    const payouts =
      result.rows.map(row => ({
        id:
          row.id,

        payout:
          row.payout_reference,

        amount:
          Number(row.amount),

        requested:
          row.requested_at,

        processed:
          row.processed_at,

        method:
          row.method,

        status:
          row.status
      }));


    return res.status(200).json({

      success: true,

      message:
        'Referral payout history fetched successfully',

      count:
        payouts.length,

      payouts

    });

  } catch (error) {

    console.error(
      'Get payout history error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// GET COMPLETE COMMISSION PAGE
// ======================================================

const getCommissionPage = async (req, res) => {

  try {

    const { referrerId } = req.params;


    // ==================================================
    // SUMMARY
    // ==================================================

    const summaryResult = await pool.query(
      `
      SELECT

        COALESCE(
          SUM(commission_amount),
          0
        ) AS total_earnings,

        COALESCE(
          SUM(
            CASE
              WHEN LOWER(status) = 'pending'
              THEN commission_amount
              ELSE 0
            END
          ),
          0
        ) AS pending,

        COALESCE(
          SUM(
            CASE
              WHEN LOWER(status) = 'approved'
              THEN commission_amount
              ELSE 0
            END
          ),
          0
        ) AS approved,

        COALESCE(
          SUM(
            CASE
              WHEN LOWER(status) = 'paid'
              THEN commission_amount
              ELSE 0
            END
          ),
          0
        ) AS paid

      FROM referral_commissions

      WHERE referrer_id = $1
      `,
      [referrerId]
    );


    // ==================================================
    // COMMISSIONS
    // ==================================================

    const commissionResult = await pool.query(
      `
      SELECT
        id,
        reference,
        commission_reference,
        customer_name,
        transaction_amount,
        commission_rate,
        commission_amount,
        commission_date,
        status

      FROM referral_commissions

      WHERE referrer_id = $1

      ORDER BY commission_date DESC, id DESC
      `,
      [referrerId]
    );


    // ==================================================
    // PAYOUTS
    // ==================================================

    const payoutResult = await pool.query(
      `
      SELECT
        id,
        payout_reference,
        amount,
        requested_at,
        processed_at,
        method,
        status

      FROM referral_payouts

      WHERE referrer_id = $1

      ORDER BY requested_at DESC, id DESC
      `,
      [referrerId]
    );


    const summary =
      summaryResult.rows[0];


    return res.status(200).json({

      success: true,

      summary: {

        totalEarnings:
          Number(summary.total_earnings),

        pending:
          Number(summary.pending),

        approved:
          Number(summary.approved),

        paid:
          Number(summary.paid)
      },


      commissions:
        commissionResult.rows.map(row => ({

          id:
            row.id,

          reference:
            row.reference,

          commissionReference:
            row.commission_reference,

          customer:
            row.customer_name,

          transaction:
            Number(row.transaction_amount),

          rate:
            Number(row.commission_rate),

          commission:
            Number(row.commission_amount),

          date:
            row.commission_date,

          status:
            row.status
        })),


      payouts:
        payoutResult.rows.map(row => ({

          id:
            row.id,

          payout:
            row.payout_reference,

          amount:
            Number(row.amount),

          requested:
            row.requested_at,

          processed:
            row.processed_at,

          method:
            row.method,

          status:
            row.status
        }))

    });

  } catch (error) {

    console.error(
      'Commission page error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// ======================================================
// EXPORT
// ======================================================

module.exports = {

  calculateCommission,

  getCommissionDashboard,

  getCommissionStatus,

  getCommissionById,

  getPayoutHistory,

  getCommissionPage

};