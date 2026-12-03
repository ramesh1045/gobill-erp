const pool = require('../config/db');
const crypto = require('crypto');

const STATUSES = [
  'Generated',
  'Active',
  'Trial',
  'Expiring Soon',
  'Expired',
  'Suspended',
  'Revoked',
  'Draft'
];

const TYPES = [
  'Trial',
  'Subscription',
  'Perpetual',
  'Enterprise',
  'OEM'
];

const PLANS = [
  'Starter',
  'Growth',
  'Professional',
  'Business',
  'Enterprise'
];

const PRODUCTS = [
  'GoBill ERP Cloud',
  'GoBill ERP Desktop',
  'GoBill POS',
  'GoBill Mobile'
];

const BRANCHES = [
  'Chennai HQ',
  'Coimbatore',
  'Madurai',
  'Bengaluru',
  'Hyderabad',
  'Kochi'
];

const createKey = () => {
  const part = () =>
    crypto.randomBytes(2).toString('hex').toUpperCase();

  return `GBL-${part()}-${part()}-${part()}`;
};

const isValidId = (id) =>
  Number.isInteger(Number(id)) && Number(id) > 0;

const licenseSelect = `
  SELECT
    id,
    license_key,
    customer_id,
    customer_name,
    dealer_id,
    dealer_name,
    product_name,
    plan_name,
    license_type,
    branch_name,
    activation_date,
    expiry_date,
    license_status,
    created_at,
    updated_at,
    CASE
      WHEN expiry_date IS NULL THEN NULL
      ELSE (expiry_date - CURRENT_DATE)
    END AS remaining_days
  FROM public.licenses
`;

// GET /api/licenses/options
exports.getOptions = async (req, res) => {
  try {
    const [dealers, customers] = await Promise.all([
      pool.query(`
        SELECT id, company_name AS dealer_name
        FROM public.dealers
        WHERE is_active = true
        ORDER BY company_name
      `),
      pool.query(`
        SELECT id, customer_name, company_name
        FROM public.customers
        ORDER BY customer_name
      `)
    ]);

    return res.json({
      success: true,
      statuses: STATUSES,
      types: TYPES,
      plans: PLANS,
      products: PRODUCTS,
      branches: BRANCHES,
      dealers: dealers.rows,
      customers: customers.rows
    });
  } catch (error) {
    console.error('getOptions:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load dropdown options',
      error: error.message
    });
  }
};

// GET /api/licenses
exports.getLicenses = async (req, res) => {
  try {
    const {
      status,
      type,
      plan,
      product,
      dealer_id,
      search,
      from_date,
      to_date
    } = req.query;

    let query = licenseSelect + ' WHERE 1 = 1';
    const values = [];

    const addFilter = (condition, value) => {
      values.push(value);
      query += ` AND ${condition} $${values.length}`;
    };

    if (status && status !== 'All statuses') {
      addFilter('license_status =', status);
    }

    if (type && type !== 'All types') {
      addFilter('license_type =', type);
    }

    if (plan && plan !== 'All plans') {
      addFilter('plan_name =', plan);
    }

    if (product && product !== 'All products') {
      addFilter('product_name =', product);
    }

    if (dealer_id) {
      if (!isValidId(dealer_id)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid dealer_id'
        });
      }
      addFilter('dealer_id =', Number(dealer_id));
    }

    if (search) {
      values.push(`%${search}%`);
      query += ` AND (
        license_key ILIKE $${values.length}
        OR customer_name ILIKE $${values.length}
        OR dealer_name ILIKE $${values.length}
      )`;
    }

    if (from_date) {
      addFilter('expiry_date >=', from_date);
    }

    if (to_date) {
      addFilter('expiry_date <=', to_date);
    }

    query += ' ORDER BY created_at DESC';

    const result = await pool.query(query, values);

    return res.json({
      success: true,
      count: result.rowCount,
      data: result.rows
    });
  } catch (error) {
    console.error('getLicenses:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch licenses',
      error: error.message
    });
  }
};

// POST /api/licenses
// Generate New License
exports.generateLicense = async (req, res) => {
  const {
    customer_id,
    dealer_id,
    product_name,
    plan_name,
    license_type,
    branch_name,
    expiry_date
  } = req.body;

  if (
    !isValidId(customer_id) ||
    !isValidId(dealer_id) ||
    !product_name ||
    !plan_name ||
    !license_type ||
    !branch_name
  ) {
    return res.status(400).json({
      success: false,
      message: 'Customer, dealer, product, plan, type and branch are required'
    });
  }

  if (!PRODUCTS.includes(product_name)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product'
    });
  }

  if (!PLANS.includes(plan_name)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid tariff plan'
    });
  }

  if (!TYPES.includes(license_type)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid license type'
    });
  }

  if (!BRANCHES.includes(branch_name)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid branch'
    });
  }

  if (
    expiry_date &&
    Number.isNaN(Date.parse(expiry_date))
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid expiry date'
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const customerResult = await client.query(
      `SELECT id, customer_name
       FROM public.customers
       WHERE id = $1`,
      [customer_id]
    );

    if (!customerResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const dealerResult = await client.query(
      `SELECT id, company_name
       FROM public.dealers
       WHERE id = $1 AND is_active = true`,
      [dealer_id]
    );

    if (!dealerResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Dealer not found'
      });
    }

    const customer = customerResult.rows[0];
    const dealer = dealerResult.rows[0];
    const licenseKey = createKey();

    const result = await client.query(
      `INSERT INTO public.licenses (
        license_key,
        customer_id,
        customer_name,
        dealer_id,
        dealer_name,
        product_name,
        plan_name,
        license_type,
        branch_name,
        expiry_date,
        license_status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Generated')
      RETURNING *`,
      [
        licenseKey,
        customer.id,
        customer.customer_name,
        dealer.id,
        dealer.company_name,
        product_name,
        plan_name,
        license_type,
        branch_name,
        expiry_date || null
      ]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      success: true,
      message: 'License generated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('generateLicense:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to generate license',
      error: error.message
    });
  } finally {
    client.release();
  }
};

// GET /api/licenses/:id
exports.getLicenseById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid license ID'
      });
    }

    const result = await pool.query(
      licenseSelect + ' WHERE id = $1',
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('getLicenseById:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch license',
      error: error.message
    });
  }
};

// PUT /api/licenses/:id
// Edit License
exports.updateLicense = async (req, res) => {
  const {
    customer_id,
    dealer_id,
    product_name,
    plan_name,
    license_type,
    branch_name,
    expiry_date
  } = req.body;

  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid license ID'
    });
  }

  if (
    !isValidId(customer_id) ||
    !isValidId(dealer_id) ||
    !PRODUCTS.includes(product_name) ||
    !PLANS.includes(plan_name) ||
    !TYPES.includes(license_type) ||
    !BRANCHES.includes(branch_name)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing license fields'
    });
  }

  try {
    const [customer, dealer] = await Promise.all([
      pool.query(
        'SELECT id, customer_name FROM customers WHERE id = $1',
        [customer_id]
      ),
      pool.query(
        'SELECT id, company_name FROM dealers WHERE id = $1',
        [dealer_id]
      )
    ]);

    if (!customer.rowCount || !dealer.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Customer or dealer not found'
      });
    }

    const result = await pool.query(
      `UPDATE public.licenses
       SET customer_id = $1,
           customer_name = $2,
           dealer_id = $3,
           dealer_name = $4,
           product_name = $5,
           plan_name = $6,
           license_type = $7,
           branch_name = $8,
           expiry_date = $9,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $10
       RETURNING *`,
      [
        customer_id,
        customer.rows[0].customer_name,
        dealer_id,
        dealer.rows[0].company_name,
        product_name,
        plan_name,
        license_type,
        branch_name,
        expiry_date || null,
        req.params.id
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      message: 'License updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('updateLicense:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update license',
      error: error.message
    });
  }
};

// PUT /api/licenses/:id/assign
exports.assignLicense = async (req, res) => {
  const {
    customer_id,
    dealer_id,
    product_name,
    plan_name
  } = req.body;

  if (
    !isValidId(req.params.id) ||
    !isValidId(customer_id) ||
    !isValidId(dealer_id) ||
    !PRODUCTS.includes(product_name) ||
    !PLANS.includes(plan_name)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid assignment details'
    });
  }

  try {
    const [customer, dealer] = await Promise.all([
      pool.query(
        'SELECT id, customer_name FROM customers WHERE id = $1',
        [customer_id]
      ),
      pool.query(
        'SELECT id, company_name FROM dealers WHERE id = $1',
        [dealer_id]
      )
    ]);

    if (!customer.rowCount || !dealer.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Customer or dealer not found'
      });
    }

    const result = await pool.query(
      `UPDATE public.licenses
       SET customer_id = $1,
           customer_name = $2,
           dealer_id = $3,
           dealer_name = $4,
           product_name = $5,
           plan_name = $6,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [
        customer_id,
        customer.rows[0].customer_name,
        dealer_id,
        dealer.rows[0].company_name,
        product_name,
        plan_name,
        req.params.id
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      message: 'License assigned successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('assignLicense:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to assign license',
      error: error.message
    });
  }
};

// PUT /api/licenses/:id/change-plan
exports.changePlan = async (req, res) => {
  const {
    plan_name,
    extend_months,
    expiry_date
  } = req.body;

  if (!isValidId(req.params.id) || !PLANS.includes(plan_name)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid license ID or tariff plan'
    });
  }

  try {
    const result = await pool.query(
      `UPDATE public.licenses
       SET plan_name = $1,
           expiry_date = CASE
             WHEN $2::date IS NOT NULL THEN $2::date
             WHEN $3::integer > 0
               THEN COALESCE(expiry_date, CURRENT_DATE)
                    + ($3::integer * INTERVAL '1 month')
             ELSE expiry_date
           END,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [
        plan_name,
        expiry_date || null,
        Number(extend_months || 0),
        req.params.id
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      message: 'Plan changed successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('changePlan:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to change plan',
      error: error.message
    });
  }
};

// PUT /api/licenses/:id/renew
exports.renewLicense = async (req, res) => {
  const { expiry_date, extend_months } = req.body;

  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid license ID'
    });
  }

  try {
    const result = await pool.query(
      `UPDATE public.licenses
       SET expiry_date = CASE
         WHEN $1::date IS NOT NULL THEN $1::date
         WHEN $2::integer > 0
           THEN COALESCE(expiry_date, CURRENT_DATE)
                + ($2::integer * INTERVAL '1 month')
         ELSE expiry_date
       END,
       license_status = 'Active',
       updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [
        expiry_date || null,
        Number(extend_months || 0),
        req.params.id
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      message: 'License renewed successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('renewLicense:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to renew license',
      error: error.message
    });
  }
};

// Common status update
const updateStatus = async (req, res, status) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid license ID'
    });
  }

  try {
    const result = await pool.query(
      `UPDATE public.licenses
       SET license_status = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [status, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      message: `License ${status.toLowerCase()} successfully`,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('updateStatus:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update license status',
      error: error.message
    });
  }
};

exports.deactivateLicense = (req, res) =>
  updateStatus(req, res, 'Inactive');

exports.activateLicense = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid license ID'
    });
  }

  try {
    const result = await pool.query(
      `UPDATE public.licenses
       SET license_status = 'Active',
           activation_date = CURRENT_DATE,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      message: 'License activated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('activateLicense:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to activate license',
      error: error.message
    });
  }
};

exports.suspendLicense = (req, res) =>
  updateStatus(req, res, 'Suspended');

exports.revokeLicense = (req, res) =>
  updateStatus(req, res, 'Revoked');

// PUT /api/licenses/:id/regenerate-key
exports.regenerateLicenseKey = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid license ID'
    });
  }

  try {
    const result = await pool.query(
      `UPDATE public.licenses
       SET license_key = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [createKey(), req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'License not found'
      });
    }

    return res.json({
      success: true,
      message: 'License key regenerated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('regenerateLicenseKey:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to regenerate license key',
      error: error.message
    });
  }
};

// GET /api/licenses/assignments
exports.getAssignments = async (req, res) => {
  try {
    const result = await pool.query(
      licenseSelect + `
        WHERE customer_id IS NOT NULL
        ORDER BY updated_at DESC
      `
    );

    return res.json({
      success: true,
      count: result.rowCount,
      data: result.rows
    });
  } catch (error) {
    console.error('getAssignments:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch assignments',
      error: error.message
    });
  }
};

// GET /api/licenses/activations
exports.getActivations = async (req, res) => {
  try {
    const result = await pool.query(
      licenseSelect + `
        WHERE activation_date IS NOT NULL
        ORDER BY activation_date DESC
      `
    );

    return res.json({
      success: true,
      count: result.rowCount,
      data: result.rows
    });
  } catch (error) {
    console.error('getActivations:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch activations',
      error: error.message
    });
  }
};

// GET /api/licenses/renewals
exports.getRenewals = async (req, res) => {
  try {
    const result = await pool.query(
      licenseSelect + `
        WHERE expiry_date IS NOT NULL
        ORDER BY updated_at DESC
      `
    );

    return res.json({
      success: true,
      count: result.rowCount,
      data: result.rows
    });
  } catch (error) {
    console.error('getRenewals:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch renewals',
      error: error.message
    });
  }
};

// GET /api/licenses/history
exports.getHistory = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id AS license_id,
        license_key,
        customer_name,
        dealer_name,
        license_status,
        created_at,
        updated_at
      FROM public.licenses
      ORDER BY updated_at DESC
    `);

    return res.json({
      success: true,
      count: result.rowCount,
      data: result.rows
    });
  } catch (error) {
    console.error('getHistory:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch license history',
      error: error.message
    });
  }
};