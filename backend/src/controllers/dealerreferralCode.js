const pool = require('../config/db');

const STATUSES = [
  'Generated',
  'Active',
  'Assigned',
  'Used',
  'Inactive',
  'Expired'
];

const BRANCHES = [
  'Mumbai HQ',
  'Pune',
  'Ahmedabad',
  'Bengaluru',
  'Delhi NCR'
];

const makeCode = (type) => {
  const prefix = type === 'Dealer' ? 'DLR' : 'REF';
  const year = new Date().getFullYear();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();

  return `${prefix}-${year}-${random}`;
};

const addActivity = async (
  client,
  codeId,
  activityType,
  description,
  performedBy = 'System'
) => {
  await client.query(
    `INSERT INTO dealer_referral_code_activity
     (code_id, activity_type, description, performed_by)
     VALUES ($1, $2, $3, $4)`,
    [codeId, activityType, description, performedBy]
  );
};

// Dropdown data
exports.getDropdowns = async (req, res) => {
  try {
    const [dealers, companies, referrals] = await Promise.all([
      pool.query(`
        SELECT id, company_name AS name
        FROM dealers
        WHERE is_active = TRUE
        ORDER BY company_name
      `),

      pool.query(`
        SELECT DISTINCT ON (company_name)
          id, company_name AS name
        FROM customers
        WHERE company_name IS NOT NULL
          AND TRIM(company_name) <> ''
        ORDER BY company_name, id
      `),

      pool.query(`
        SELECT id, full_name AS name
        FROM referrals
        WHERE is_active = TRUE
        ORDER BY full_name
      `)
    ]);

    res.json({
      success: true,
      statuses: STATUSES,
      branches: BRANCHES,
      dealers: dealers.rows,
      companies: companies.rows,
      referralPartners: referrals.rows
    });
  } catch (error) {
    console.error('Dropdown error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load dropdown data'
    });
  }
};


// Generate Dealer / Referral Code
exports.generateCode = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      codeType,
      dealerId,
      referralId,
      customerId,
      branch,
      status = 'Generated',
      performedBy = 'System'
    } = req.body;

    if (!['Dealer', 'Referral'].includes(codeType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid code type'
      });
    }

    if (!BRANCHES.includes(branch)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid branch'
      });
    }

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    let companyName = null;

    if (codeType === 'Dealer') {
      if (dealerId) {
        const dealer = await client.query(
          `SELECT id FROM dealers
           WHERE id = $1 AND is_active = TRUE`,
          [dealerId]
        );

        if (!dealer.rowCount) {
          return res.status(400).json({
            success: false,
            message: 'Dealer not found'
          });
        }
      }

      if (customerId) {
        const customer = await client.query(
          `SELECT company_name
           FROM customers
           WHERE id = $1`,
          [customerId]
        );

        if (!customer.rowCount) {
          return res.status(400).json({
            success: false,
            message: 'Company not found'
          });
        }

        companyName = customer.rows[0].company_name;
      }
    } else {
      if (referralId) {
        const referral = await client.query(
          `SELECT id FROM referrals
           WHERE id = $1 AND is_active = TRUE`,
          [referralId]
        );

        if (!referral.rowCount) {
          return res.status(400).json({
            success: false,
            message: 'Referral partner not found'
          });
        }
      }
    }

    await client.query('BEGIN');

    let code;
    let exists = true;

    while (exists) {
      code = makeCode(codeType);

      const check = await client.query(
        `SELECT id FROM dealer_referral_codes WHERE code = $1`,
        [code]
      );

      exists = check.rowCount > 0;
    }

    const assignedId = codeType === 'Dealer' ? dealerId || null : null;
    const assignedReferralId =
      codeType === 'Referral' ? referralId || null : null;

    const finalStatus =
      assignedId || assignedReferralId ? 'Assigned' : status;

    const result = await client.query(
      `INSERT INTO dealer_referral_codes
       (
         code, code_type, dealer_id, referral_id,
         customer_id, company_name, branch, status,
         assigned_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,
         CASE WHEN $3::integer IS NOT NULL
                   OR $4::integer IS NOT NULL
              THEN NOW() ELSE NULL END)
       RETURNING *`,
      [
        code,
        codeType,
        assignedId,
        assignedReferralId,
        codeType === 'Dealer' ? customerId || null : null,
        companyName,
        branch,
        finalStatus
      ]
    );

    const saved = result.rows[0];

    await addActivity(
      client,
      saved.id,
      'Code generated',
      `${code} created from the admin console`,
      performedBy
    );

    if (assignedId || assignedReferralId) {
      await addActivity(
        client,
        saved.id,
        'Code assigned',
        codeType === 'Dealer'
          ? 'Dealer assigned'
          : 'Referral partner assigned',
        performedBy
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Code generated successfully',
      data: saved
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Generate code error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to generate code'
    });
  } finally {
    client.release();
  }
};


// Dealer Codes / Referral Codes list
exports.getCodes = async (req, res) => {
  try {
    const {
      type,
      status,
      search,
      fromDate,
      toDate
    } = req.query;

    const values = [];
    const conditions = [];

    if (type && ['Dealer', 'Referral'].includes(type)) {
      values.push(type);
      conditions.push(`c.code_type = $${values.length}`);
    }

    if (status && status !== 'All statuses') {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status filter'
        });
      }

      values.push(status);
      conditions.push(`c.status = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`
        (
          c.code ILIKE $${values.length}
          OR d.company_name ILIKE $${values.length}
          OR r.full_name ILIKE $${values.length}
          OR c.company_name ILIKE $${values.length}
        )
      `);
    }

    if (fromDate) {
      values.push(fromDate);
      conditions.push(`c.generated_at::date >= $${values.length}`);
    }

    if (toDate) {
      values.push(toDate);
      conditions.push(`c.generated_at::date <= $${values.length}`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const result = await pool.query(
      `
      SELECT
        c.id,
        c.code,
        c.code_type,
        c.dealer_id,
        c.referral_id,
        c.customer_id,
        c.company_name,
        c.branch,
        c.status,
        c.usage_count,
        c.generated_at,
        c.assigned_at,
        d.company_name AS dealer_name,
        r.full_name AS referral_name
      FROM dealer_referral_codes c
      LEFT JOIN dealers d ON d.id = c.dealer_id
      LEFT JOIN referrals r ON r.id = c.referral_id
      ${where}
      ORDER BY c.generated_at DESC
      `,
      values
    );

    res.json({
      success: true,
      count: result.rowCount,
      data: result.rows
    });
  } catch (error) {
    console.error('Get codes error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch codes'
    });
  }
};


// View single code
exports.getCodeById = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        c.*,
        d.company_name AS dealer_name,
        r.full_name AS referral_name
      FROM dealer_referral_codes c
      LEFT JOIN dealers d ON d.id = c.dealer_id
      LEFT JOIN referrals r ON r.id = c.referral_id
      WHERE c.id = $1
      `,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Code not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('View code error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch code'
    });
  }
};


// Edit existing code details
exports.updateCode = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      dealerId,
      referralId,
      customerId,
      branch,
      status,
      performedBy = 'System'
    } = req.body;

    const current = await client.query(
      `SELECT * FROM dealer_referral_codes WHERE id = $1`,
      [req.params.id]
    );

    if (!current.rowCount) {
      return res.status(404).json({
        success: false,
        message: 'Code not found'
      });
    }

    const code = current.rows[0];

    if (!BRANCHES.includes(branch)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid branch'
      });
    }

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    let companyName = null;

    if (code.code_type === 'Dealer') {
      if (dealerId) {
        const dealer = await client.query(
          `SELECT id FROM dealers WHERE id = $1 AND is_active = TRUE`,
          [dealerId]
        );

        if (!dealer.rowCount) {
          return res.status(400).json({
            success: false,
            message: 'Dealer not found'
          });
        }
      }

      if (customerId) {
        const customer = await client.query(
          `SELECT company_name FROM customers WHERE id = $1`,
          [customerId]
        );

        if (!customer.rowCount) {
          return res.status(400).json({
            success: false,
            message: 'Company not found'
          });
        }

        companyName = customer.rows[0].company_name;
      }
    } else if (referralId) {
      const referral = await client.query(
        `SELECT id FROM referrals WHERE id = $1 AND is_active = TRUE`,
        [referralId]
      );

      if (!referral.rowCount) {
        return res.status(400).json({
          success: false,
          message: 'Referral partner not found'
        });
      }
    }

    await client.query('BEGIN');

    const updated = await client.query(
      `
      UPDATE dealer_referral_codes
      SET
        dealer_id = $2,
        referral_id = $3,
        customer_id = $4,
        company_name = $5,
        branch = $6,
        status = $7,
        assigned_at = CASE
          WHEN $2::integer IS NOT NULL OR $3::integer IS NOT NULL
          THEN COALESCE(assigned_at, NOW())
          ELSE NULL
        END,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [
        req.params.id,
        code.code_type === 'Dealer' ? dealerId || null : null,
        code.code_type === 'Referral' ? referralId || null : null,
        code.code_type === 'Dealer' ? customerId || null : null,
        companyName,
        branch,
        status
      ]
    );

    await addActivity(
      client,
      req.params.id,
      'Code updated',
      `${code.code} details updated`,
      performedBy
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Code updated successfully',
      data: updated.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Update code error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to update code'
    });
  } finally {
    client.release();
  }
};


// Deactivate / Activate
exports.updateCodeStatus = async (req, res) => {
  const client = await pool.connect();

  try {
    const { status, performedBy = 'System' } = req.body;

    if (!STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    await client.query('BEGIN');

    const result = await client.query(
      `
      UPDATE dealer_referral_codes
      SET status = $2, updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [req.params.id, status]
    );

    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Code not found'
      });
    }

    await addActivity(
      client,
      req.params.id,
      `Code ${status.toLowerCase()}`,
      `Status changed to ${status}`,
      performedBy
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Status updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to update status'
    });
  } finally {
    client.release();
  }
};


// Regenerate code
exports.regenerateCode = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const current = await client.query(
      `SELECT * FROM dealer_referral_codes WHERE id = $1 FOR UPDATE`,
      [req.params.id]
    );

    if (!current.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Code not found'
      });
    }

    const oldCode = current.rows[0];

    let newCode;
    let exists = true;

    while (exists) {
      newCode = makeCode(oldCode.code_type);

      const check = await client.query(
        `SELECT id FROM dealer_referral_codes WHERE code = $1`,
        [newCode]
      );

      exists = check.rowCount > 0;
    }

    const updated = await client.query(
      `
      UPDATE dealer_referral_codes
      SET code = $2, updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [req.params.id, newCode]
    );

    await addActivity(
      client,
      req.params.id,
      'Code regenerated',
      `${oldCode.code} regenerated as ${newCode}`
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Code regenerated successfully',
      data: updated.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Regenerate code error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to regenerate code'
    });
  } finally {
    client.release();
  }
};


// Dashboard summary
exports.getDashboard = async (req, res) => {
  try {
    const summary = await pool.query(`
      SELECT
        COUNT(*)::integer AS total_codes,
        COUNT(*) FILTER (WHERE status = 'Active')::integer AS active_codes,
        COUNT(*) FILTER (
          WHERE generated_at::date = CURRENT_DATE
        )::integer AS generated_today,
        COUNT(*) FILTER (
          WHERE usage_count = 0
        )::integer AS unused_codes
      FROM dealer_referral_codes
    `);

    const dealerReferral = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE code_type = 'Dealer')::integer
          AS total_dealer_codes,
        COUNT(*) FILTER (
          WHERE code_type = 'Dealer' AND status = 'Active'
        )::integer AS active_dealer_codes,
        COUNT(*) FILTER (WHERE code_type = 'Referral')::integer
          AS total_referral_codes,
        COUNT(*) FILTER (
          WHERE code_type = 'Referral' AND status = 'Active'
        )::integer AS active_referral_codes,
        COUNT(*) FILTER (
          WHERE generated_at::date = CURRENT_DATE
        )::integer AS generated_today,
        COALESCE(SUM(usage_count), 0)::integer AS codes_used
      FROM dealer_referral_codes
    `);

    const statusBreakdown = await pool.query(`
      SELECT status, COUNT(*)::integer AS count
      FROM dealer_referral_codes
      GROUP BY status
      ORDER BY status
    `);

    const monthly = await pool.query(`
      SELECT
        TO_CHAR(month_date, 'Mon') AS month,
        dealer_count,
        referral_count
      FROM (
        SELECT
          DATE_TRUNC('month', generated_at) AS month_date,
          COUNT(*) FILTER (WHERE code_type = 'Dealer')::integer
            AS dealer_count,
          COUNT(*) FILTER (WHERE code_type = 'Referral')::integer
            AS referral_count
        FROM dealer_referral_codes
        WHERE generated_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months'
        GROUP BY DATE_TRUNC('month', generated_at)
      ) monthly_data
      ORDER BY month_date
    `);

    const commission = await pool.query(`
      SELECT
        COALESCE((
          SELECT SUM(commission_amount)
          FROM dealer_commission_transactions
        ), 0) +
        COALESCE((
          SELECT SUM(commission_amount)
          FROM referral_commission_transactions
        ), 0) AS commission_linked
    `);

    const activity = await pool.query(`
      SELECT
        a.id,
        a.activity_type,
        a.description,
        a.performed_by,
        a.created_at,
        c.code,
        c.code_type
      FROM dealer_referral_code_activity a
      JOIN dealer_referral_codes c ON c.id = a.code_id
      ORDER BY a.created_at DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      summary: summary.rows[0],
      dealerReferral: dealerReferral.rows[0],
      statusBreakdown: statusBreakdown.rows,
      monthlyGeneration: monthly.rows,
      commissionLinked: commission.rows[0].commission_linked,
      recentActivity: activity.rows
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load dashboard'
    });
  }
};


// Commission Link page
exports.getCommissionLink = async (req, res) => {
  try {
    const { search, type } = req.query;

    const values = [];
    const conditions = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`
        (
          c.code ILIKE $${values.length}
          OR d.company_name ILIKE $${values.length}
          OR r.full_name ILIKE $${values.length}
        )
      `);
    }

    if (type && type !== 'All code types') {
      if (!['Dealer', 'Referral'].includes(type)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid code type'
        });
      }

      values.push(type);
      conditions.push(`c.code_type = $${values.length}`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const result = await pool.query(
      `
      SELECT
        c.id,
        c.code,
        c.code_type,
        CASE
          WHEN c.code_type = 'Dealer' THEN d.company_name
          ELSE r.full_name
        END AS owner,
        c.usage_count AS customers,
        COALESCE(dc.subscriptions_invoices, 0) AS subscriptions_invoices,
        COALESCE(dc.commission_generated, 0) AS commission_generated,
        COALESCE(dc.pending, 0) AS pending,
        COALESCE(dc.paid, 0) AS paid
      FROM dealer_referral_codes c
      LEFT JOIN dealers d ON d.id = c.dealer_id
      LEFT JOIN referrals r ON r.id = c.referral_id

      LEFT JOIN LATERAL (
        SELECT
          COUNT(*)::integer AS subscriptions_invoices,
          COALESCE(SUM(commission_amount), 0) AS commission_generated,
          COALESCE(SUM(commission_amount) FILTER (
            WHERE status = 'Pending'
          ), 0) AS pending,
          COALESCE(SUM(commission_amount) FILTER (
            WHERE status = 'Paid'
          ), 0) AS paid
        FROM dealer_commission_transactions
        WHERE c.code_type = 'Dealer'
          AND dealer_id = c.dealer_id
      ) dc ON TRUE

      ${where}
      ORDER BY c.generated_at DESC
      `,
      values
    );

    const referralResult = await pool.query(`
      SELECT
        referral_id,
        COUNT(*)::integer AS transaction_count,
        COALESCE(SUM(commission_amount), 0) AS commission_generated,
        COALESCE(SUM(commission_amount) FILTER (
          WHERE status = 'Pending'
        ), 0) AS pending,
        COALESCE(SUM(commission_amount) FILTER (
          WHERE status = 'Paid'
        ), 0) AS paid
      FROM referral_commission_transactions
      GROUP BY referral_id
    `);

    const referralMap = new Map(
      referralResult.rows.map(row => [Number(row.referral_id), row])
    );

    const data = result.rows.map(row => {
      if (row.code_type === 'Referral') {
        const totals = referralMap.get(
          Number(row.referral_id)
        );

        return {
          ...row,
          subscriptions_invoices: totals?.transaction_count || 0,
          commission_generated: totals?.commission_generated || 0,
          pending: totals?.pending || 0,
          paid: totals?.paid || 0
        };
      }

      return row;
    });

    res.json({
      success: true,
      linkedCustomers: data.reduce(
        (sum, item) => sum + Number(item.customers || 0), 0
      ),
      commissionGenerated: data.reduce(
        (sum, item) => sum + Number(item.commission_generated || 0), 0
      ),
      pendingCommission: data.reduce(
        (sum, item) => sum + Number(item.pending || 0), 0
      ),
      paidCommission: data.reduce(
        (sum, item) => sum + Number(item.paid || 0), 0
      ),
      data
    });
  } catch (error) {
    console.error('Commission link error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load commission link'
    });
  }
};


// Recent activity
exports.getActivity = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        a.id,
        a.activity_type,
        a.description,
        a.performed_by,
        a.created_at,
        c.code,
        c.code_type
      FROM dealer_referral_code_activity a
      JOIN dealer_referral_codes c ON c.id = a.code_id
      ORDER BY a.created_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load activity'
    });
  }
};


// Export data as CSV
exports.exportCodes = async (req, res) => {
  try {
    const { type } = req.query;

    const values = [];
    let where = '';

    if (type && ['Dealer', 'Referral'].includes(type)) {
      values.push(type);
      where = 'WHERE c.code_type = $1';
    }

    const result = await pool.query(
      `
      SELECT
        c.code,
        c.code_type,
        d.company_name AS dealer_name,
        r.full_name AS referral_name,
        c.company_name,
        c.branch,
        c.generated_at,
        c.assigned_at,
        c.usage_count,
        c.status
      FROM dealer_referral_codes c
      LEFT JOIN dealers d ON d.id = c.dealer_id
      LEFT JOIN referrals r ON r.id = c.referral_id
      ${where}
      ORDER BY c.generated_at DESC
      `,
      values
    );

    const headers = [
      'Code',
      'Type',
      'Dealer Name',
      'Referral Name',
      'Company',
      'Branch',
      'Generated Date',
      'Assigned Date',
      'Usage',
      'Status'
    ];

    const escapeCsv = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const lines = [
      headers.map(escapeCsv).join(','),
      ...result.rows.map(row => [
        row.code,
        row.code_type,
        row.dealer_name,
        row.referral_name,
        row.company_name,
        row.branch,
        row.generated_at,
        row.assigned_at,
        row.usage_count,
        row.status
      ].map(escapeCsv).join(','))
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="dealer-referral-codes.csv"'
    );

    res.send('\uFEFF' + lines.join('\n'));
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to export codes'
    });
  }
};