const pool = require('../config/db');

const PLAN_TYPES = ['Free', 'Standard', 'Premium', 'Enterprise', 'Custom'];
const BILLING_CYCLES = [
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
  'Lifetime'
];
const PLAN_STATUSES = ['Active', 'Inactive'];

const SUBSCRIPTION_STATUSES = [
  'Active',
  'Expiring Soon',
  'Expired',
  'Suspended',
  'Cancelled'
];

const PAYMENT_STATUSES = ['Paid', 'Pending', 'Failed', 'Refunded'];

const MODULES = [
  'Sales / Billing',
  'Inventory',
  'Purchase',
  'Accounts',
  'Reports',
  'Production',
  'Service Center',
  'Warranty',
  'Retailer',
  'Dealer',
  'Notifications',
  'Advanced Reports',
  'Custom Add-ons'
];

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const addActivity = async (
  client,
  plan,
  activity,
  description = '',
  performedBy = 'Admin'
) => {
  await client.query(
    `INSERT INTO tariff_plan_activity
     (plan_id, plan_name, plan_code, activity, description, performed_by)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      plan?.id || null,
      plan?.plan_name || null,
      plan?.plan_code || null,
      activity,
      description,
      performedBy
    ]
  );
};

const getPlan = async (client, id) => {
  const result = await client.query(
    'SELECT * FROM tariff_plans WHERE id = $1',
    [id]
  );

  return result.rows[0];
};

const getPlanWithFeatures = async (client, id) => {
  const plan = await getPlan(client, id);
  if (!plan) return null;

  const features = await client.query(
    `SELECT module_name, enabled, usage_limit, user_limit, document_limit
     FROM tariff_plan_features
     WHERE plan_id = $1
     ORDER BY id`,
    [id]
  );

  return { ...plan, features: features.rows };
};

const calculateFinalPrice = (body) => {
  const base = Number(body.base_price || 0);
  const discount = Number(body.discount || 0);
  const dealerPrice = Number(body.dealer_price || 0);
  const promotionalPrice = Number(body.promotional_price || 0);
  const customPrice = Number(body.custom_price || 0);

  if (
    [base, discount, dealerPrice, promotionalPrice, customPrice].some(
      (value) => !Number.isFinite(value) || value < 0
    )
  ) {
    throw new Error('Invalid pricing values');
  }

  if (discount > 100) {
    throw new Error('Discount cannot exceed 100');
  }

  if (customPrice > 0) return customPrice;
  if (promotionalPrice > 0) return promotionalPrice;

  return Number((base - (base * discount) / 100).toFixed(2));
};

const validatePlan = (body) => {
  const required = [
    'plan_name',
    'plan_code',
    'plan_type',
    'billing_cycle'
  ];

  for (const field of required) {
    if (!body[field] || !String(body[field]).trim()) {
      throw new Error(`${field} is required`);
    }
  }

  if (!PLAN_TYPES.includes(body.plan_type)) {
    throw new Error('Invalid plan type');
  }

  if (!BILLING_CYCLES.includes(body.billing_cycle)) {
    throw new Error('Invalid billing cycle');
  }

  if (body.status && !PLAN_STATUSES.includes(body.status)) {
    throw new Error('Invalid plan status');
  }

  if (body.features && !Array.isArray(body.features)) {
    throw new Error('Features must be an array');
  }

  if (body.features) {
    for (const feature of body.features) {
      if (!MODULES.includes(feature.module_name)) {
        throw new Error(`Invalid module: ${feature.module_name}`);
      }
    }
  }
};

const saveFeatures = async (client, planId, features = []) => {
  await client.query(
    'DELETE FROM tariff_plan_features WHERE plan_id = $1',
    [planId]
  );

  for (const moduleName of MODULES) {
    const feature = features.find(
      (item) => item.module_name === moduleName
    ) || {};

    await client.query(
      `INSERT INTO tariff_plan_features
       (plan_id, module_name, enabled, usage_limit, user_limit, document_limit)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        planId,
        moduleName,
        feature.enabled === true,
        Number(feature.usage_limit || 0),
        Number(feature.user_limit || 0),
        Number(feature.document_limit || 0)
      ]
    );
  }
};

/* ---------------------------------------------------
   DROPDOWN OPTIONS
--------------------------------------------------- */

exports.getDropdowns = asyncHandler(async (req, res) => {
  res.json({
    planTypes: PLAN_TYPES,
    billingCycles: BILLING_CYCLES,
    planStatuses: PLAN_STATUSES,
    validityStates: ['Active', 'Expiring Soon', 'Expired'],
    subscriptionStatuses: SUBSCRIPTION_STATUSES,
    paymentStatuses: PAYMENT_STATUSES,
    modules: MODULES
  });
});

/* ---------------------------------------------------
   DASHBOARD
--------------------------------------------------- */

exports.getDashboard = asyncHandler(async (req, res) => {
  const stats = await pool.query(`
    SELECT
      COUNT(*)::int AS total_plans,
      COUNT(*) FILTER (WHERE status = 'Active')::int AS active_plans,
      COUNT(*) FILTER (WHERE status = 'Inactive')::int AS inactive_plans
    FROM tariff_plans
  `);

  const subscriptionStats = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'Active')::int AS active_subscriptions,
      COALESCE(SUM(amount) FILTER (WHERE status = 'Active'), 0) AS recurring_value
    FROM tariff_subscriptions
  `);

  const expiring = await pool.query(`
    SELECT COUNT(*)::int AS count
    FROM tariff_plans
    WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
  `);

  const freePlans = await pool.query(`
    SELECT COUNT(*)::int AS count
    FROM tariff_plans
    WHERE plan_type = 'Free'
  `);

  const paidPlans = await pool.query(`
    SELECT COUNT(*)::int AS count
    FROM tariff_plans
    WHERE plan_type <> 'Free'
  `);

  const subscribers = await pool.query(`
    SELECT
      p.plan_name,
      p.plan_code,
      COUNT(s.id)::int AS subscribers
    FROM tariff_plans p
    LEFT JOIN tariff_subscriptions s
      ON s.plan_id = p.id AND s.status = 'Active'
    GROUP BY p.id
    ORDER BY subscribers DESC, p.plan_name
  `);

  const planTypes = await pool.query(`
    SELECT plan_type, COUNT(*)::int AS total
    FROM tariff_plans
    GROUP BY plan_type
    ORDER BY plan_type
  `);

  const recentActivity = await pool.query(`
    SELECT
      id, plan_name, plan_code, activity,
      description, activity_date, performed_by
    FROM tariff_plan_activity
    ORDER BY activity_date DESC
    LIMIT 20
  `);

  res.json({
    summary: {
      ...stats.rows[0],
      ...subscriptionStats.rows[0],
      expiring_soon: expiring.rows[0].count,
      free_plans: freePlans.rows[0].count,
      paid_plans: paidPlans.rows[0].count
    },
    subscribers_by_plan: subscribers.rows,
    plan_types: planTypes.rows,
    recent_activity: recentActivity.rows
  });
});

/* ---------------------------------------------------
   PLANS LIST
--------------------------------------------------- */

exports.getPlans = asyncHandler(async (req, res) => {
  const {
    search = '',
    plan_type,
    status,
    billing_cycle,
    expiry
  } = req.query;

  const values = [];
  const conditions = [];

  if (search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(
      `(p.plan_name ILIKE $${values.length}
        OR p.plan_code ILIKE $${values.length})`
    );
  }

  if (plan_type && plan_type !== 'All plan types') {
    values.push(plan_type);
    conditions.push(`p.plan_type = $${values.length}`);
  }

  if (status && status !== 'All statuses') {
    values.push(status);
    conditions.push(`p.status = $${values.length}`);
  }

  if (billing_cycle && billing_cycle !== 'All billing cycles') {
    values.push(billing_cycle);
    conditions.push(`p.billing_cycle = $${values.length}`);
  }

  if (expiry && expiry !== 'Any expiry') {
    if (expiry === 'Active') {
      conditions.push(
        `(p.expiry_date IS NULL OR p.expiry_date > CURRENT_DATE + INTERVAL '30 days')`
      );
    } else if (expiry === 'Expiring Soon') {
      conditions.push(
        `p.expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'`
      );
    } else if (expiry === 'Expired') {
      conditions.push(`p.expiry_date < CURRENT_DATE`);
    }
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const result = await pool.query(
    `SELECT
       p.*,
       COUNT(s.id) FILTER (WHERE s.status = 'Active')::int
         AS active_subscribers
     FROM tariff_plans p
     LEFT JOIN tariff_subscriptions s ON s.plan_id = p.id
     ${where}
     GROUP BY p.id
     ORDER BY p.id DESC`,
    values
  );

  res.json({ data: result.rows });
});

/* ---------------------------------------------------
   CREATE PLAN
--------------------------------------------------- */

exports.createPlan = asyncHandler(async (req, res) => {
  const body = req.body;
  validatePlan(body);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const finalPrice = calculateFinalPrice(body);

    const result = await client.query(
      `INSERT INTO tariff_plans (
        plan_name, plan_code, description, plan_type,
        billing_cycle, status, base_price, discount,
        dealer_price, promotional_price, custom_price,
        final_price, validity_days, renewal_period_days,
        grace_period_days, start_date, expiry_date,
        reminder_days, auto_renewal
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,
        $13,$14,$15,$16,$17,$18,$19
      )
      RETURNING *`,
      [
        body.plan_name,
        body.plan_code,
        body.description || null,
        body.plan_type,
        body.billing_cycle,
        body.status || 'Active',
        Number(body.base_price || 0),
        Number(body.discount || 0),
        Number(body.dealer_price || 0),
        Number(body.promotional_price || 0),
        Number(body.custom_price || 0),
        finalPrice,
        Number(body.validity_days || 30),
        Number(body.renewal_period_days || 30),
        Number(body.grace_period_days || 7),
        body.start_date || null,
        body.expiry_date || null,
        Number(body.reminder_days || 7),
        body.auto_renewal === true
      ]
    );

    const plan = result.rows[0];

    await saveFeatures(client, plan.id, body.features || []);

    await addActivity(
      client,
      plan,
      'Plan created',
      `${plan.plan_name} plan created`
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Tariff plan created successfully',
      data: await getPlanWithFeatures(pool, plan.id)
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Plan code already exists' });
    }
    throw error;
  } finally {
    client.release();
  }
});

/* ---------------------------------------------------
   PLAN DETAILS
--------------------------------------------------- */

exports.getPlanById = asyncHandler(async (req, res) => {
  const data = await getPlanWithFeatures(pool, req.params.id);

  if (!data) {
    return res.status(404).json({ message: 'Plan not found' });
  }

  res.json({ data });
});

/* ---------------------------------------------------
   UPDATE PLAN
--------------------------------------------------- */

exports.updatePlan = asyncHandler(async (req, res) => {
  const body = req.body;
  validatePlan(body);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const oldPlan = await getPlan(client, req.params.id);

    if (!oldPlan) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Plan not found' });
    }

    const finalPrice = calculateFinalPrice(body);

    const result = await client.query(
      `UPDATE tariff_plans SET
        plan_name = $1,
        plan_code = $2,
        description = $3,
        plan_type = $4,
        billing_cycle = $5,
        status = $6,
        base_price = $7,
        discount = $8,
        dealer_price = $9,
        promotional_price = $10,
        custom_price = $11,
        final_price = $12,
        validity_days = $13,
        renewal_period_days = $14,
        grace_period_days = $15,
        start_date = $16,
        expiry_date = $17,
        reminder_days = $18,
        auto_renewal = $19,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $20
       RETURNING *`,
      [
        body.plan_name,
        body.plan_code,
        body.description || null,
        body.plan_type,
        body.billing_cycle,
        body.status || oldPlan.status,
        Number(body.base_price || 0),
        Number(body.discount || 0),
        Number(body.dealer_price || 0),
        Number(body.promotional_price || 0),
        Number(body.custom_price || 0),
        finalPrice,
        Number(body.validity_days || 30),
        Number(body.renewal_period_days || 30),
        Number(body.grace_period_days || 7),
        body.start_date || null,
        body.expiry_date || null,
        Number(body.reminder_days || 7),
        body.auto_renewal === true,
        req.params.id
      ]
    );

    await saveFeatures(client, req.params.id, body.features || []);

    await addActivity(
      client,
      result.rows[0],
      'Plan updated',
      `${result.rows[0].plan_name} plan updated`
    );

    await client.query('COMMIT');

    res.json({
      message: 'Plan updated successfully',
      data: await getPlanWithFeatures(pool, req.params.id)
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Plan code already exists' });
    }
    throw error;
  } finally {
    client.release();
  }
});

/* ---------------------------------------------------
   DUPLICATE PLAN
--------------------------------------------------- */

exports.duplicatePlan = asyncHandler(async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const source = await getPlanWithFeatures(client, req.params.id);

    if (!source) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Plan not found' });
    }

    const newCode = req.body.plan_code;
    const newName = req.body.plan_name;

    if (!newCode || !newName) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: 'plan_name and plan_code are required'
      });
    }

    const result = await client.query(
      `INSERT INTO tariff_plans (
        plan_name, plan_code, description, plan_type,
        billing_cycle, status, base_price, discount,
        dealer_price, promotional_price, custom_price,
        final_price, validity_days, renewal_period_days,
        grace_period_days, start_date, expiry_date,
        reminder_days, auto_renewal
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,
        $13,$14,$15,$16,$17,$18,$19
      )
      RETURNING *`,
      [
        newName,
        newCode,
        source.description,
        source.plan_type,
        source.billing_cycle,
        source.status,
        source.base_price,
        source.discount,
        source.dealer_price,
        source.promotional_price,
        source.custom_price,
        source.final_price,
        source.validity_days,
        source.renewal_period_days,
        source.grace_period_days,
        source.start_date,
        source.expiry_date,
        source.reminder_days,
        source.auto_renewal
      ]
    );

    await saveFeatures(client, result.rows[0].id, source.features);

    await addActivity(
      client,
      result.rows[0],
      'Plan duplicated',
      `Duplicated from ${source.plan_name}`
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Plan duplicated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Plan code already exists' });
    }
    throw error;
  } finally {
    client.release();
  }
});

/* ---------------------------------------------------
   CHANGE PLAN STATUS
--------------------------------------------------- */

exports.changePlanStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!PLAN_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Status must be Active or Inactive' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE tariff_plans
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [status, req.params.id]
    );

    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Plan not found' });
    }

    await addActivity(
      client,
      result.rows[0],
      status === 'Active' ? 'Plan activated' : 'Plan deactivated',
      `${result.rows[0].plan_name} status changed to ${status}`
    );

    await client.query('COMMIT');

    res.json({ message: 'Plan status updated', data: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

/* ---------------------------------------------------
   DELETE PLAN
--------------------------------------------------- */

exports.deletePlan = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `DELETE FROM tariff_plans p
     WHERE p.id = $1
       AND NOT EXISTS (
         SELECT 1 FROM tariff_subscriptions s WHERE s.plan_id = p.id
       )
     RETURNING *`,
    [req.params.id]
  );

  if (!result.rowCount) {
    return res.status(400).json({
      message: 'Plan not found or has subscriptions'
    });
  }

  res.json({ message: 'Plan deleted successfully' });
});

/* ---------------------------------------------------
   FEATURE MATRIX
--------------------------------------------------- */

exports.getFeatureMatrix = asyncHandler(async (req, res) => {
  const { plan_id } = req.query;

  if (!plan_id) {
    return res.status(400).json({ message: 'plan_id is required' });
  }

  const plan = await getPlan(pool, plan_id);

  if (!plan) {
    return res.status(404).json({ message: 'Plan not found' });
  }

  const result = await pool.query(
    `SELECT module_name, enabled, usage_limit, user_limit, document_limit
     FROM tariff_plan_features
     WHERE plan_id = $1
     ORDER BY id`,
    [plan_id]
  );

  res.json({
    plan: {
      id: plan.id,
      plan_name: plan.plan_name,
      plan_code: plan.plan_code
    },
    features: result.rows
  });
});

/* ---------------------------------------------------
   UPDATE FEATURE MATRIX
--------------------------------------------------- */

exports.updateFeatureMatrix = asyncHandler(async (req, res) => {
  const { plan_id, features } = req.body;

  if (!plan_id || !Array.isArray(features)) {
    return res.status(400).json({
      message: 'plan_id and features are required'
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const plan = await getPlan(client, plan_id);

    if (!plan) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Plan not found' });
    }

    await saveFeatures(client, plan_id, features);

    await addActivity(
      client,
      plan,
      'Feature matrix updated',
      `Feature matrix updated for ${plan.plan_name}`
    );

    await client.query('COMMIT');

    const result = await client.query(
      `SELECT module_name, enabled, usage_limit, user_limit, document_limit
       FROM tariff_plan_features
       WHERE plan_id = $1
       ORDER BY id`,
      [plan_id]
    );

    res.json({
      message: 'Feature matrix updated successfully',
      features: result.rows
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

/* ---------------------------------------------------
   VALIDITY PAGE
--------------------------------------------------- */

exports.getValidity = asyncHandler(async (req, res) => {
  const { search = '', state } = req.query;

  const values = [];
  const conditions = [];

  if (search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(`plan_name ILIKE $${values.length}`);
  }

  if (state && state !== 'Any validity state') {
    if (state === 'Active') {
      conditions.push(
        `(expiry_date IS NULL OR expiry_date > CURRENT_DATE + INTERVAL '30 days')`
      );
    } else if (state === 'Expiring Soon') {
      conditions.push(
        `expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'`
      );
    } else if (state === 'Expired') {
      conditions.push(`expiry_date < CURRENT_DATE`);
    }
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const [stats, plans] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) FILTER (
          WHERE expiry_date IS NULL
             OR expiry_date > CURRENT_DATE + INTERVAL '30 days'
        )::int AS active,
        COUNT(*) FILTER (
          WHERE expiry_date BETWEEN CURRENT_DATE
            AND CURRENT_DATE + INTERVAL '30 days'
        )::int AS expiring_soon,
        COUNT(*) FILTER (WHERE expiry_date < CURRENT_DATE)::int AS expired
      FROM tariff_plans
    `),
    pool.query(
      `SELECT id, plan_name, plan_code, start_date, expiry_date,
              validity_days, renewal_period_days, grace_period_days,
              auto_renewal, reminder_days,
              CASE
                WHEN expiry_date < CURRENT_DATE THEN 'Expired'
                WHEN expiry_date <= CURRENT_DATE + INTERVAL '30 days'
                  THEN 'Expiring Soon'
                ELSE 'Active'
              END AS validity_state
       FROM tariff_plans
       ${where}
       ORDER BY expiry_date NULLS LAST`,
      values
    )
  ]);

  res.json({
    summary: stats.rows[0],
    data: plans.rows
  });
});

/* ---------------------------------------------------
   UPDATE VALIDITY
--------------------------------------------------- */

exports.updateValidity = asyncHandler(async (req, res) => {
  const {
    start_date,
    expiry_date,
    grace_period_days,
    auto_renewal,
    reminder_days
  } = req.body;

  const result = await pool.query(
    `UPDATE tariff_plans SET
       start_date = $1,
       expiry_date = $2,
       grace_period_days = $3,
       auto_renewal = $4,
       reminder_days = $5,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = $6
     RETURNING *`,
    [
      start_date || null,
      expiry_date || null,
      Number(grace_period_days || 0),
      auto_renewal === true,
      Number(reminder_days || 0),
      req.params.id
    ]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: 'Plan not found' });
  }

  const client = await pool.connect();

  try {
    await addActivity(
      client,
      result.rows[0],
      'Validity updated',
      `Validity updated for ${result.rows[0].plan_name}`
    );
  } finally {
    client.release();
  }

  res.json({
    message: 'Validity updated successfully',
    data: result.rows[0]
  });
});

/* ---------------------------------------------------
   SUBSCRIPTIONS LIST
--------------------------------------------------- */

exports.getSubscriptions = asyncHandler(async (req, res) => {
  const {
    search = '',
    status,
    dealer,
    plan,
    payment
  } = req.query;

  const values = [];
  const conditions = [];

  if (search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(
      `(s.customer_name ILIKE $${values.length}
        OR COALESCE(s.dealer_name, 'Direct (No dealer)') ILIKE $${values.length}
        OR p.plan_name ILIKE $${values.length})`
    );
  }

  if (status && status !== 'All statuses') {
    values.push(status);
    conditions.push(`s.status = $${values.length}`);
  }

  if (dealer && dealer !== 'All dealers') {
    if (dealer === 'Direct (No dealer)') {
      conditions.push(`s.dealer_name IS NULL`);
    } else {
      values.push(dealer);
      conditions.push(`s.dealer_name = $${values.length}`);
    }
  }

  if (plan && plan !== 'All plans') {
    values.push(plan);
    conditions.push(`p.plan_name = $${values.length}`);
  }

  if (payment && payment !== 'Any payment') {
    values.push(payment);
    conditions.push(`s.payment_status = $${values.length}`);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const result = await pool.query(
    `SELECT
       s.id,
       s.customer_name,
       COALESCE(s.dealer_name, 'Direct (No dealer)') AS dealer_name,
       p.plan_name,
       p.plan_code,
       s.start_date,
       s.expiry_date,
       s.renewal_date,
       s.amount,
       s.payment_status,
       s.status,
       s.plan_id
     FROM tariff_subscriptions s
     LEFT JOIN tariff_plans p ON p.id = s.plan_id
     ${where}
     ORDER BY s.id DESC`,
    values
  );

  res.json({ data: result.rows });
});

/* ---------------------------------------------------
   SUBSCRIPTION FILTER OPTIONS
--------------------------------------------------- */

exports.getSubscriptionFilters = asyncHandler(async (req, res) => {
  const [dealers, plans] = await Promise.all([
    pool.query(`
      SELECT DISTINCT dealer_name
      FROM tariff_subscriptions
      WHERE dealer_name IS NOT NULL
      ORDER BY dealer_name
    `),
    pool.query(`
      SELECT plan_name
      FROM tariff_plans
      ORDER BY plan_name
    `)
  ]);

  res.json({
    statuses: ['All statuses', ...SUBSCRIPTION_STATUSES],
    dealers: [
      'All dealers',
      ...dealers.rows.map((row) => row.dealer_name),
      'Direct (No dealer)'
    ],
    plans: ['All plans', ...plans.rows.map((row) => row.plan_name)],
    payments: ['Any payment', ...PAYMENT_STATUSES]
  });
});

/* ---------------------------------------------------
   UPGRADE / DOWNGRADE
--------------------------------------------------- */

const changeSubscriptionPlan = async (req, res, action) => {
  const { new_plan_id } = req.body;

  if (!new_plan_id) {
    return res.status(400).json({ message: 'new_plan_id is required' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const subscriptionResult = await client.query(
      `SELECT * FROM tariff_subscriptions
       WHERE id = $1 FOR UPDATE`,
      [req.params.id]
    );

    if (!subscriptionResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Subscription not found' });
    }

    const subscription = subscriptionResult.rows[0];
    const newPlan = await getPlan(client, new_plan_id);

    if (!newPlan || newPlan.status !== 'Active') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Selected plan is unavailable' });
    }

    const oldPlan = await getPlan(client, subscription.plan_id);

    await client.query(
      `UPDATE tariff_subscriptions
       SET plan_id = $1,
           amount = $2,
           expiry_date = CASE
             WHEN $3 = 'Lifetime' THEN NULL
             ELSE CURRENT_DATE + ($4 * INTERVAL '1 day')
           END,
           renewal_date = CASE
             WHEN $3 = 'Lifetime' THEN NULL
             ELSE CURRENT_DATE + ($4 * INTERVAL '1 day')
           END,
           status = 'Active',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5`,
      [
        newPlan.id,
        newPlan.final_price,
        newPlan.billing_cycle,
        newPlan.validity_days,
        subscription.id
      ]
    );

    await addActivity(
      client,
      newPlan,
      action,
      `${subscription.customer_name}: ${oldPlan?.plan_name || 'Unknown'} to ${newPlan.plan_name}`
    );

    await client.query('COMMIT');

    res.json({ message: `${action} successful` });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

exports.upgradeSubscription = asyncHandler(async (req, res) => {
  return changeSubscriptionPlan(req, res, 'Upgrade');
});

exports.downgradeSubscription = asyncHandler(async (req, res) => {
  return changeSubscriptionPlan(req, res, 'Downgrade');
});

/* ---------------------------------------------------
   RENEW SUBSCRIPTION
--------------------------------------------------- */

exports.renewSubscription = asyncHandler(async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `SELECT s.*, p.plan_name, p.plan_code, p.validity_days,
              p.billing_cycle, p.final_price
       FROM tariff_subscriptions s
       JOIN tariff_plans p ON p.id = s.plan_id
       WHERE s.id = $1
       FOR UPDATE`,
      [req.params.id]
    );

    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Subscription not found' });
    }

    const subscription = result.rows[0];

    const update = await client.query(
      `UPDATE tariff_subscriptions
       SET start_date = CURRENT_DATE,
           expiry_date = CASE
             WHEN $1 = 'Lifetime' THEN NULL
             ELSE GREATEST(COALESCE(expiry_date, CURRENT_DATE), CURRENT_DATE)
                  + ($2 * INTERVAL '1 day')
           END,
           renewal_date = CASE
             WHEN $1 = 'Lifetime' THEN NULL
             ELSE GREATEST(COALESCE(expiry_date, CURRENT_DATE), CURRENT_DATE)
                  + ($2 * INTERVAL '1 day')
           END,
           amount = $3,
           status = 'Active',
           payment_status = 'Pending',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [
        subscription.billing_cycle,
        subscription.validity_days,
        subscription.final_price,
        req.params.id
      ]
    );

    await addActivity(
      client,
      subscription,
      'Subscription renewed',
      `${subscription.customer_name} subscription renewed`
    );

    await client.query('COMMIT');

    res.json({
      message: 'Subscription renewed successfully',
      data: update.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

/* ---------------------------------------------------
   SUSPEND SUBSCRIPTION
--------------------------------------------------- */

exports.suspendSubscription = asyncHandler(async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE tariff_subscriptions
       SET status = 'Suspended',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );

    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Subscription not found' });
    }

    const subscription = result.rows[0];
    const plan = await getPlan(client, subscription.plan_id);

    await addActivity(
      client,
      plan,
      'Subscription suspended',
      `${subscription.customer_name} subscription suspended`
    );

    await client.query('COMMIT');

    res.json({
      message: 'Subscription suspended successfully',
      data: subscription
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

/* ---------------------------------------------------
   PRICING PAGE
--------------------------------------------------- */

exports.getPricing = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;

  const values = [];
  let where = '';

  if (search.trim()) {
    values.push(`%${search.trim()}%`);
    where = `WHERE plan_name ILIKE $1 OR plan_code ILIKE $1`;
  }

  const result = await pool.query(
    `SELECT
       id, plan_name, plan_code, base_price, discount,
       dealer_price, promotional_price, custom_price,
       final_price, billing_cycle
     FROM tariff_plans
     ${where}
     ORDER BY id`,
    values
  );

  res.json({ data: result.rows });
});

/* ---------------------------------------------------
   EXPORT DATA
--------------------------------------------------- */

exports.exportPlans = asyncHandler(async (req, res) => {
  const result = await pool.query(`
    SELECT
      plan_name, plan_code, plan_type, status,
      base_price, discount, dealer_price,
      promotional_price, custom_price, final_price,
      billing_cycle, validity_days, expiry_date
    FROM tariff_plans
    ORDER BY id
  `);

  res.json({ data: result.rows });
});

exports.exportSubscriptions = asyncHandler(async (req, res) => {
  const result = await pool.query(`
    SELECT
      s.customer_name,
      COALESCE(s.dealer_name, 'Direct (No dealer)') AS dealer_name,
      p.plan_name,
      s.start_date,
      s.expiry_date,
      s.renewal_date,
      s.amount,
      s.payment_status,
      s.status
    FROM tariff_subscriptions s
    LEFT JOIN tariff_plans p ON p.id = s.plan_id
    ORDER BY s.id DESC
  `);

  res.json({ data: result.rows });
});