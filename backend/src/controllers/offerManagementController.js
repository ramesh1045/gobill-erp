const pool = require('../config/db');
const crypto = require('crypto');

const OFFER_TYPES = [
  'Percentage Discount',
  'Fixed Amount Discount',
  'Special Pricing',
  'Dealer Offer',
  'Promotional Offer'
];

const DISCOUNT_TYPES = ['Percentage', 'Fixed Amount', 'Flat Price'];

const PLANS = [
  'All Plans',
  'Starter',
  'Growth',
  'Professional',
  'Enterprise',
  'GST Filing Add-on'
];

const CUSTOMER_TYPES = [
  'All Customers',
  'Selected Customers',
  'Dealers',
  'Retailers',
  'Referral Partners'
];

const BRANCHES = [
  'Head Office',
  'Coimbatore',
  'Chennai',
  'Bengaluru',
  'Hyderabad'
];

const STATUSES = [
  'Draft',
  'Scheduled',
  'Active',
  'Paused',
  'Expired',
  'Exhausted'
];

const PRODUCTS = [
  'GoBill Billing',
  'GoBill Inventory',
  'GoBill GST Suite',
  'GoBill POS Terminal',
  'GoBill Payroll',
  'GoBill Mobile App'
];

function generateOfferCode() {
  return 'GB' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

function generateOfferId() {
  return 'OFR-' + Date.now().toString().slice(-6);
}

function getCurrentStatus(offer) {
  const today = new Date().toISOString().slice(0, 10);

  if (offer.status === 'Draft' || offer.status === 'Paused') {
    return offer.status;
  }

  if (offer.end_date < today) {
    return 'Expired';
  }

  if (offer.total_usage_limit > 0 &&
      Number(offer.used_count || 0) >= offer.total_usage_limit) {
    return 'Exhausted';
  }

  if (offer.start_date > today) {
    return 'Scheduled';
  }

  if (offer.status === 'Expired' || offer.status === 'Exhausted') {
    return offer.status;
  }

  return 'Active';
}

function validateOffer(body) {
  const required = [
    'offer_name',
    'offer_type',
    'discount_type',
    'applicable_plan',
    'applicable_customer_type',
    'branch',
    'start_date',
    'end_date'
  ];

  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      return `${field} is required`;
    }
  }

  if (!OFFER_TYPES.includes(body.offer_type)) {
    return 'Invalid offer type';
  }

  if (!DISCOUNT_TYPES.includes(body.discount_type)) {
    return 'Invalid discount type';
  }

  if (!PLANS.includes(body.applicable_plan)) {
    return 'Invalid applicable plan';
  }

  if (!CUSTOMER_TYPES.includes(body.applicable_customer_type)) {
    return 'Invalid customer type';
  }

  if (!BRANCHES.includes(body.branch)) {
    return 'Invalid branch';
  }

  if (body.status && !STATUSES.includes(body.status)) {
    return 'Invalid status';
  }

  if (new Date(body.end_date) < new Date(body.start_date)) {
    return 'End date must be after or equal to start date';
  }

  return null;
}

/* -----------------------------------------
   GET: Dropdown options
----------------------------------------- */
exports.getOfferDropdowns = async (req, res) => {
  try {
    const dealers = await pool.query(`
      SELECT id, company_name
      FROM dealers
      WHERE is_active = true
      ORDER BY company_name
    `);

    res.json({
      success: true,
      offerTypes: OFFER_TYPES,
      discountTypes: DISCOUNT_TYPES,
      plans: PLANS,
      customerTypes: CUSTOMER_TYPES,
      branches: BRANCHES,
      statuses: STATUSES,
      products: PRODUCTS,
      dealers: dealers.rows
    });
  } catch (error) {
    console.error('getOfferDropdowns:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load offer dropdowns'
    });
  }
};

/* -----------------------------------------
   GET: Offer list + filters + search
----------------------------------------- */
exports.getOffers = async (req, res) => {
  try {
    const {
      search = '',
      status = '',
      type = '',
      plan = '',
      customerType = '',
      fromDate = '',
      toDate = ''
    } = req.query;

    const values = [];
    const conditions = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(o.offer_name ILIKE $${values.length}
          OR o.offer_code ILIKE $${values.length}
          OR o.offer_id ILIKE $${values.length})`
      );
    }

    if (status && status !== 'All statuses') {
      values.push(status);
      conditions.push(`o.status = $${values.length}`);
    }

    if (type && type !== 'All types') {
      values.push(type);
      conditions.push(`o.offer_type = $${values.length}`);
    }

    if (plan && plan !== 'All Plans') {
      values.push(plan);
      conditions.push(`o.applicable_plan = $${values.length}`);
    }

    if (customerType && customerType !== 'All Customers') {
      values.push(customerType);
      conditions.push(`o.applicable_customer_type = $${values.length}`);
    }

    if (fromDate) {
      values.push(fromDate);
      conditions.push(`o.start_date >= $${values.length}`);
    }

    if (toDate) {
      values.push(toDate);
      conditions.push(`o.end_date <= $${values.length}`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const result = await pool.query(
      `
      SELECT
        o.*,
        COALESCE(r.used_count, 0)::int AS used_count,
        COALESCE(r.total_discount, 0)::numeric AS total_discount,
        d.company_name AS dealer_name
      FROM offers o
      LEFT JOIN (
        SELECT
          offer_id,
          COUNT(*) AS used_count,
          SUM(discount_amount) AS total_discount
        FROM offer_redemptions
        GROUP BY offer_id
      ) r ON r.offer_id = o.id
      LEFT JOIN dealers d ON d.id = o.applicable_dealer_id
      ${where}
      ORDER BY o.created_at DESC
      `,
      values
    );

    const offers = result.rows.map(offer => ({
      ...offer,
      status: getCurrentStatus(offer)
    }));

    res.json({
      success: true,
      count: offers.length,
      offers
    });
  } catch (error) {
    console.error('getOffers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch offers'
    });
  }
};

/* -----------------------------------------
   GET: Dashboard summary cards
----------------------------------------- */
exports.getOfferSummary = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::int AS total_offers,

        COUNT(*) FILTER (
          WHERE status = 'Active'
            AND CURRENT_DATE BETWEEN start_date AND end_date
        )::int AS active_offers,

        COUNT(*) FILTER (
          WHERE status = 'Scheduled'
             OR start_date > CURRENT_DATE
        )::int AS scheduled_offers,

        COUNT(*) FILTER (
          WHERE end_date < CURRENT_DATE
             OR status = 'Expired'
        )::int AS expired_offers,

        COUNT(*) FILTER (
          WHERE total_usage_limit > 0
        )::int AS offers_with_usage_limit

      FROM offers
    `);

    const redemptions = await pool.query(`
      SELECT
        COUNT(*)::int AS total_redemptions,
        COALESCE(SUM(discount_amount), 0)::numeric AS total_discount
      FROM offer_redemptions
    `);

    const usage = await pool.query(`
      SELECT
        COALESCE(SUM(
          GREATEST(o.total_usage_limit - COALESCE(r.used_count, 0), 0)
        ), 0)::int AS remaining_usage
      FROM offers o
      LEFT JOIN (
        SELECT offer_id, COUNT(*) AS used_count
        FROM offer_redemptions
        GROUP BY offer_id
      ) r ON r.offer_id = o.id
      WHERE o.total_usage_limit > 0
    `);

    res.json({
      success: true,
      summary: {
        ...result.rows[0],
        total_redemptions: redemptions.rows[0].total_redemptions,
        total_discount: redemptions.rows[0].total_discount,
        remaining_usage: usage.rows[0].remaining_usage
      }
    });
  } catch (error) {
    console.error('getOfferSummary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load offer summary'
    });
  }
};

/* -----------------------------------------
   POST: Create Offer
----------------------------------------- */
exports.createOffer = async (req, res) => {
  try {
    const errorMessage = validateOffer(req.body);

    if (errorMessage) {
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }

    const {
      offer_name,
      offer_code,
      description,
      offer_type,
      discount_type,
      discount_value = 0,
      maximum_discount = null,
      applicable_plan,
      applicable_customer_type,
      applicable_dealer_id = null,
      branch,
      minimum_purchase_value = 0,
      start_date,
      end_date,
      total_usage_limit = 0,
      per_customer_limit = 1,
      per_dealer_limit = 1,
      status = 'Draft',
      selected_customer_ids = [],
      specific_products = []
    } = req.body;

    if (Number(discount_value) < 0 ||
        Number(maximum_discount || 0) < 0 ||
        Number(minimum_purchase_value) < 0 ||
        Number(total_usage_limit) < 0 ||
        Number(per_customer_limit) < 1 ||
        Number(per_dealer_limit) < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid discount or usage limit value'
      });
    }

    if (discount_type === 'Percentage' && Number(discount_value) > 100) {
      return res.status(400).json({
        success: false,
        message: 'Percentage discount cannot exceed 100'
      });
    }

    if (!Array.isArray(selected_customer_ids) ||
        !Array.isArray(specific_products)) {
      return res.status(400).json({
        success: false,
        message: 'Selected customers and products must be arrays'
      });
    }

    if (!specific_products.every(product => PRODUCTS.includes(product))) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product selected'
      });
    }

    if (applicable_dealer_id) {
      const dealer = await pool.query(
        'SELECT id FROM dealers WHERE id = $1 AND is_active = true',
        [applicable_dealer_id]
      );

      if (!dealer.rowCount) {
        return res.status(400).json({
          success: false,
          message: 'Selected dealer is not available'
        });
      }
    }

    const finalCode = offer_code || generateOfferCode();

    const result = await pool.query(
      `
      INSERT INTO offers (
        offer_id,
        offer_name,
        offer_code,
        description,
        offer_type,
        discount_type,
        discount_value,
        maximum_discount,
        applicable_plan,
        applicable_customer_type,
        applicable_dealer_id,
        branch,
        minimum_purchase_value,
        start_date,
        end_date,
        total_usage_limit,
        per_customer_limit,
        per_dealer_limit,
        status,
        selected_customer_ids,
        specific_products
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,
        $13,$14,$15,$16,$17,$18,$19,$20::jsonb,$21::jsonb
      )
      RETURNING *
      `,
      [
        generateOfferId(),
        offer_name,
        finalCode,
        description || null,
        offer_type,
        discount_type,
        discount_value,
        maximum_discount,
        applicable_plan,
        applicable_customer_type,
        applicable_dealer_id,
        branch,
        minimum_purchase_value,
        start_date,
        end_date,
        total_usage_limit,
        per_customer_limit,
        per_dealer_limit,
        status,
        JSON.stringify(selected_customer_ids),
        JSON.stringify(specific_products)
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Offer created successfully',
      offer: result.rows[0]
    });
  } catch (error) {
    console.error('createOffer:', error);

    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Offer code already exists. Generate another code.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create offer'
    });
  }
};

/* -----------------------------------------
   GET: Single offer details
----------------------------------------- */
exports.getOfferById = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        o.*,
        COALESCE(r.used_count, 0)::int AS used_count,
        COALESCE(r.total_discount, 0)::numeric AS total_discount,
        d.company_name AS dealer_name
      FROM offers o
      LEFT JOIN (
        SELECT
          offer_id,
          COUNT(*) AS used_count,
          SUM(discount_amount) AS total_discount
        FROM offer_redemptions
        GROUP BY offer_id
      ) r ON r.offer_id = o.id
      LEFT JOIN dealers d ON d.id = o.applicable_dealer_id
      WHERE o.id = $1
      `,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    res.json({
      success: true,
      offer: {
        ...result.rows[0],
        status: getCurrentStatus(result.rows[0])
      }
    });
  } catch (error) {
    console.error('getOfferById:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch offer'
    });
  }
};

/* -----------------------------------------
   PUT: Edit Offer
----------------------------------------- */
exports.updateOffer = async (req, res) => {
  try {
    const errorMessage = validateOffer(req.body);

    if (errorMessage) {
      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }

    const {
      offer_name,
      offer_code,
      description,
      offer_type,
      discount_type,
      discount_value,
      maximum_discount,
      applicable_plan,
      applicable_customer_type,
      applicable_dealer_id,
      branch,
      minimum_purchase_value,
      start_date,
      end_date,
      total_usage_limit,
      per_customer_limit,
      per_dealer_limit,
      status,
      selected_customer_ids = [],
      specific_products = []
    } = req.body;

    const result = await pool.query(
      `
      UPDATE offers SET
        offer_name = $1,
        offer_code = $2,
        description = $3,
        offer_type = $4,
        discount_type = $5,
        discount_value = $6,
        maximum_discount = $7,
        applicable_plan = $8,
        applicable_customer_type = $9,
        applicable_dealer_id = $10,
        branch = $11,
        minimum_purchase_value = $12,
        start_date = $13,
        end_date = $14,
        total_usage_limit = $15,
        per_customer_limit = $16,
        per_dealer_limit = $17,
        status = $18,
        selected_customer_ids = $19::jsonb,
        specific_products = $20::jsonb,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $21
      RETURNING *
      `,
      [
        offer_name,
        offer_code,
        description || null,
        offer_type,
        discount_type,
        discount_value,
        maximum_discount,
        applicable_plan,
        applicable_customer_type,
        applicable_dealer_id || null,
        branch,
        minimum_purchase_value,
        start_date,
        end_date,
        total_usage_limit,
        per_customer_limit,
        per_dealer_limit,
        status,
        JSON.stringify(selected_customer_ids),
        JSON.stringify(specific_products),
        req.params.id
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    res.json({
      success: true,
      message: 'Offer updated successfully',
      offer: result.rows[0]
    });
  } catch (error) {
    console.error('updateOffer:', error);

    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Offer code already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update offer'
    });
  }
};

/* -----------------------------------------
   POST: Duplicate Offer
----------------------------------------- */
exports.duplicateOffer = async (req, res) => {
  try {
    const result = await pool.query(
      `
      INSERT INTO offers (
        offer_id,
        offer_name,
        offer_code,
        description,
        offer_type,
        discount_type,
        discount_value,
        maximum_discount,
        applicable_plan,
        applicable_customer_type,
        applicable_dealer_id,
        branch,
        minimum_purchase_value,
        start_date,
        end_date,
        total_usage_limit,
        per_customer_limit,
        per_dealer_limit,
        status,
        selected_customer_ids,
        specific_products
      )
      SELECT
        $2,
        offer_name || ' Copy',
        $3,
        description,
        offer_type,
        discount_type,
        discount_value,
        maximum_discount,
        applicable_plan,
        applicable_customer_type,
        applicable_dealer_id,
        branch,
        minimum_purchase_value,
        start_date,
        end_date,
        total_usage_limit,
        per_customer_limit,
        per_dealer_limit,
        'Draft',
        selected_customer_ids,
        specific_products
      FROM offers
      WHERE id = $1
      RETURNING *
      `,
      [req.params.id, generateOfferId(), generateOfferCode()]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Offer duplicated successfully',
      offer: result.rows[0]
    });
  } catch (error) {
    console.error('duplicateOffer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to duplicate offer'
    });
  }
};

/* -----------------------------------------
   PATCH: Change status (Pause / Activate)
----------------------------------------- */
exports.updateOfferStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid offer status'
      });
    }

    const result = await pool.query(
      `
      UPDATE offers
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
      `,
      [status, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    res.json({
      success: true,
      message: 'Offer status updated successfully',
      offer: result.rows[0]
    });
  } catch (error) {
    console.error('updateOfferStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update offer status'
    });
  }
};

/* -----------------------------------------
   DELETE: Delete Offer
----------------------------------------- */
exports.deleteOffer = async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM offers WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    res.json({
      success: true,
      message: 'Offer deleted successfully'
    });
  } catch (error) {
    console.error('deleteOffer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete offer'
    });
  }
};

/* -----------------------------------------
   GET: Reaching Limit offers
----------------------------------------- */
exports.getOffersReachingLimit = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.*,
        COUNT(r.id)::int AS used_count,
        GREATEST(
          o.total_usage_limit - COUNT(r.id),
          0
        )::int AS remaining_usage
      FROM offers o
      LEFT JOIN offer_redemptions r ON r.offer_id = o.id
      WHERE o.total_usage_limit > 0
      GROUP BY o.id
      HAVING COUNT(r.id) >= o.total_usage_limit * 0.80
      ORDER BY COUNT(r.id)::numeric / o.total_usage_limit DESC
    `);

    res.json({
      success: true,
      offers: result.rows.map(offer => ({
        ...offer,
        status: getCurrentStatus(offer)
      }))
    });
  } catch (error) {
    console.error('getOffersReachingLimit:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch offers reaching limit'
    });
  }
};

/* -----------------------------------------
   GET: Analytics
----------------------------------------- */
exports.getOfferAnalytics = async (req, res) => {
  try {
    const summary = await pool.query(`
      SELECT
        COUNT(*)::int AS total_redemptions,
        COALESCE(SUM(discount_amount), 0)::numeric AS total_discount_given
      FROM offer_redemptions
    `);

    const usage = await pool.query(`
      SELECT
        COALESCE(SUM(
          GREATEST(o.total_usage_limit - COALESCE(r.used_count, 0), 0)
        ), 0)::int AS remaining_usage
      FROM offers o
      LEFT JOIN (
        SELECT offer_id, COUNT(*) AS used_count
        FROM offer_redemptions
        GROUP BY offer_id
      ) r ON r.offer_id = o.id
      WHERE o.total_usage_limit > 0
    `);

    const mostUsed = await pool.query(`
      SELECT
        o.id,
        o.offer_name,
        o.offer_code,
        o.total_usage_limit,
        COUNT(r.id)::int AS used_count
      FROM offers o
      LEFT JOIN offer_redemptions r ON r.offer_id = o.id
      GROUP BY o.id
      ORDER BY COUNT(r.id) DESC
      LIMIT 6
    `);

    const nearingExpiry = await pool.query(`
      SELECT
        id,
        offer_name,
        offer_code,
        end_date,
        (end_date - CURRENT_DATE)::int AS days_left
      FROM offers
      WHERE end_date >= CURRENT_DATE
        AND end_date <= CURRENT_DATE + INTERVAL '15 days'
        AND status NOT IN ('Draft', 'Paused')
      ORDER BY end_date ASC
    `);

    res.json({
      success: true,
      analytics: {
        total_redemptions: summary.rows[0].total_redemptions,
        remaining_usage: usage.rows[0].remaining_usage,
        total_discount_given: summary.rows[0].total_discount_given,
        most_used_offers: mostUsed.rows,
        offers_nearing_expiry: nearingExpiry.rows
      }
    });
  } catch (error) {
    console.error('getOfferAnalytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch offer analytics'
    });
  }
};

/* -----------------------------------------
   POST: Record redemption
   Used by invoice/payment flow when an offer
   is actually applied.
----------------------------------------- */
exports.recordRedemption = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      offer_id,
      customer_id = null,
      dealer_id = null,
      invoice_id = null,
      discount_amount
    } = req.body;

    if (!offer_id || discount_amount === undefined ||
        Number(discount_amount) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Offer ID and valid discount amount are required'
      });
    }

    await client.query('BEGIN');

    const offerResult = await client.query(
      `
      SELECT *
      FROM offers
      WHERE id = $1
      FOR UPDATE
      `,
      [offer_id]
    );

    if (!offerResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Offer not found'
      });
    }

    const offer = offerResult.rows[0];
    const today = new Date().toISOString().slice(0, 10);

    if (offer.status !== 'Active' ||
        today < String(offer.start_date).slice(0, 10) ||
        today > String(offer.end_date).slice(0, 10)) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Offer is not active'
      });
    }

    const countResult = await client.query(
      `
      SELECT
        COUNT(*)::int AS total_used,
        COUNT(*) FILTER (WHERE customer_id = $2)::int AS customer_used,
        COUNT(*) FILTER (WHERE dealer_id = $3)::int AS dealer_used
      FROM offer_redemptions
      WHERE offer_id = $1
      `,
      [offer_id, customer_id, dealer_id]
    );

    const counts = countResult.rows[0];

    if (offer.total_usage_limit > 0 &&
        counts.total_used >= offer.total_usage_limit) {
      await client.query(
        `UPDATE offers SET status = 'Exhausted' WHERE id = $1`,
        [offer_id]
      );

      await client.query('COMMIT');

      return res.status(400).json({
        success: false,
        message: 'Offer usage limit reached'
      });
    }

    if (customer_id &&
        counts.customer_used >= offer.per_customer_limit) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Customer usage limit reached'
      });
    }

    if (dealer_id &&
        counts.dealer_used >= offer.per_dealer_limit) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Dealer usage limit reached'
      });
    }

    const inserted = await client.query(
      `
      INSERT INTO offer_redemptions (
        offer_id,
        customer_id,
        dealer_id,
        invoice_id,
        discount_amount
      )
      VALUES ($1,$2,$3,$4,$5)
      RETURNING *
      `,
      [
        offer_id,
        customer_id,
        dealer_id,
        invoice_id,
        discount_amount
      ]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Offer redemption recorded',
      redemption: inserted.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('recordRedemption:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record offer redemption'
    });
  } finally {
    client.release();
  }
};

/* -----------------------------------------
   GET: Export offers as CSV
----------------------------------------- */
exports.exportOffers = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.offer_id,
        o.offer_name,
        o.offer_code,
        o.offer_type,
        o.applicable_plan,
        o.discount_type,
        o.discount_value,
        o.start_date,
        o.end_date,
        o.total_usage_limit,
        COUNT(r.id)::int AS used_count,
        o.status
      FROM offers o
      LEFT JOIN offer_redemptions r ON r.offer_id = o.id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `);

    const headers = [
      'Offer ID',
      'Offer Name',
      'Offer Code',
      'Offer Type',
      'Applicable Plan',
      'Discount Type',
      'Discount Value',
      'Start Date',
      'End Date',
      'Usage Limit',
      'Used',
      'Status'
    ];

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const rows = result.rows.map(row => [
      row.offer_id,
      row.offer_name,
      row.offer_code,
      row.offer_type,
      row.applicable_plan,
      row.discount_type,
      row.discount_value,
      row.start_date,
      row.end_date,
      row.total_usage_limit,
      row.used_count,
      getCurrentStatus(row)
    ]);

    const csv = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="offers.csv"'
    );

    res.send(csv);
  } catch (error) {
    console.error('exportOffers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export offers'
    });
  }
};