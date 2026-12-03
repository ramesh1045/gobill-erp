const pool = require("../config/db");
const bcrypt = require("bcryptjs");

const STATUSES = ["Pending", "Approved", "Rejected"];

const BRANCHES = [
  "Mumbai HQ",
  "Pune",
  "Ahmedabad",
  "Bengaluru",
  "Delhi NCR"
];

const TYPES = ["user", "dealer", "referral"];

const PREFIXES = {
  user: "ACU",
  dealer: "ACD",
  referral: "ACR"
};

function makeCode(type, id) {
  return `${PREFIXES[type]}-${String(id).padStart(4, "0")}`;
}

function asyncHandler(fn) {
  return (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
}

function parseDate(value, endOfDay = false) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setHours(23, 59, 59, 999);
  }

  return date;
}

function getType(req) {
  const type = String(req.params.type || "").toLowerCase();
  return TYPES.includes(type) ? type : null;
}

async function getDealerNames() {
  const result = await pool.query(`
    SELECT company_name
    FROM dealers
    WHERE company_name IS NOT NULL
      AND TRIM(company_name) <> ''
    ORDER BY company_name
  `);

  return result.rows.map(row => row.company_name);
}

async function getBranches() {
  const result = await pool.query(`
    SELECT branch_name
    FROM dealers
    WHERE branch_name IS NOT NULL
      AND TRIM(branch_name) <> ''
    GROUP BY branch_name
    ORDER BY branch_name
  `);

  const databaseBranches = result.rows.map(row => row.branch_name);
  return [...new Set([...BRANCHES, ...databaseBranches])];
}

// GET /api/activation-center/dropdowns
exports.getDropdowns = asyncHandler(async (req, res) => {
  const [dealerNames, branches] = await Promise.all([
    getDealerNames(),
    getBranches()
  ]);

  res.json({
    statuses: ["All statuses", ...STATUSES],
    branches: ["All branches", ...branches],
    dealerMappings: dealerNames
  });
});

// GET /api/activation-center/summary
exports.getSummary = asyncHandler(async (req, res) => {
  const result = await pool.query(`
    SELECT
      COUNT(*) FILTER (
        WHERE request_type = 'user' AND status = 'Pending'
      )::int AS pending_user_requests,

      COUNT(*) FILTER (
        WHERE request_type = 'dealer' AND status = 'Pending'
      )::int AS pending_dealer_requests,

      COUNT(*) FILTER (
        WHERE request_type = 'referral' AND status = 'Pending'
      )::int AS pending_referral_requests,

      COUNT(*) FILTER (
        WHERE status = 'Approved'
          AND reviewed_at >= CURRENT_DATE
          AND reviewed_at < CURRENT_DATE + INTERVAL '1 day'
      )::int AS approved_today,

      COUNT(*) FILTER (
        WHERE status = 'Rejected'
          AND reviewed_at >= CURRENT_DATE
          AND reviewed_at < CURRENT_DATE + INTERVAL '1 day'
      )::int AS rejected_today

    FROM activation_requests
  `);

  res.json(result.rows[0]);
});

// GET /api/activation-center/:type
exports.getRequests = asyncHandler(async (req, res) => {
  const type = getType(req);

  if (!type) {
    return res.status(400).json({ message: "Invalid request type" });
  }

  const {
    search = "",
    status = "",
    branch = "",
    fromDate = "",
    toDate = "",
    page = "1",
    limit = "20"
  } = req.query;

  const conditions = ["request_type = $1"];
  const values = [type];

  function addCondition(sql, value) {
    values.push(value);
    conditions.push(sql.replace("?", `$${values.length}`));
  }

  if (status && status !== "All statuses") {
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    addCondition("status = ?", status);
  }

  if (branch && branch !== "All branches") {
    addCondition("branch_name = ?", branch);
  }

  const from = parseDate(fromDate);
  const to = parseDate(toDate, true);

  if (fromDate && !from) {
    return res.status(400).json({ message: "Invalid fromDate" });
  }

  if (toDate && !to) {
    return res.status(400).json({ message: "Invalid toDate" });
  }

  if (from) addCondition("registration_date >= ?", from);
  if (to) addCondition("registration_date <= ?", to);

  if (String(search).trim()) {
    values.push(`%${String(search).trim()}%`);
    const p = `$${values.length}`;

    conditions.push(`(
      COALESCE(full_name, '') ILIKE ${p}
      OR COALESCE(username, '') ILIKE ${p}
      OR COALESCE(email, '') ILIKE ${p}
      OR COALESCE(mobile, '') ILIKE ${p}
      OR COALESCE(request_code, '') ILIKE ${p}
      OR COALESCE(dealer_name, '') ILIKE ${p}
      OR COALESCE(data->>'dealer_code', '') ILIKE ${p}
      OR COALESCE(data->>'gst_number', '') ILIKE ${p}
      OR COALESCE(data->>'referral_code', '') ILIKE ${p}
      OR COALESCE(data->>'referred_by', '') ILIKE ${p}
    )`);
  }

  const where = conditions.join(" AND ");
  const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number.parseInt(limit, 10) || 20)
  );
  const offset = (pageNumber - 1) * pageSize;

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM activation_requests
     WHERE ${where}`,
    values
  );

  const rowsResult = await pool.query(
    `SELECT id, request_type, request_code, full_name, username,
            email, mobile, branch_name, dealer_name, status,
            registration_date, remarks, data
     FROM activation_requests
     WHERE ${where}
     ORDER BY id DESC
     LIMIT $${values.length + 1}
     OFFSET $${values.length + 2}`,
    [...values, pageSize, offset]
  );

  res.json({
    data: rowsResult.rows,
    pagination: {
      page: pageNumber,
      limit: pageSize,
      total: countResult.rows[0].total,
      totalPages: Math.ceil(countResult.rows[0].total / pageSize)
    }
  });
});

// POST /api/activation-center/:type
exports.createRequest = asyncHandler(async (req, res) => {
  const type = getType(req);

  if (!type) {
    return res.status(400).json({ message: "Invalid request type" });
  }

  const body = { ...req.body };
  const status = body.status || "Pending";

  if (!["Pending", "Approved"].includes(status)) {
    return res.status(400).json({
      message: "New request status must be Pending or Approved"
    });
  }

  const branchName = String(body.branch || "").trim();
  const remarks = body.remarks ? String(body.remarks).trim() : null;

  if (type === "user") {
    const required = [
      "fullName", "username", "email", "mobile",
      "password", "confirmPassword", "role", "branch"
    ];

    const missing = required.filter(
      key => !String(body[key] ?? "").trim()
    );

    if (missing.length) {
      return res.status(400).json({
        message: "Required fields are missing",
        fields: missing
      });
    }

    if (body.password !== body.confirmPassword) {
      return res.status(400).json({
        message: "Password and confirm password do not match"
      });
    }

    body.password = await bcrypt.hash(body.password, 12);
    delete body.confirmPassword;
  }

  if (type === "dealer") {
    const required = [
      "dealerName", "dealerCode", "gstNumber", "panNumber",
      "contactPerson", "mobile", "email", "address",
      "city", "state", "pincode", "branch"
    ];

    const missing = required.filter(
      key => !String(body[key] ?? "").trim()
    );

    if (missing.length) {
      return res.status(400).json({
        message: "Required fields are missing",
        fields: missing
      });
    }
  }

  if (type === "referral") {
    const required = [
      "referralName", "referralCode", "mobile", "email",
      "dealerMapping", "branch"
    ];

    const missing = required.filter(
      key => !String(body[key] ?? "").trim()
    );

    if (missing.length) {
      return res.status(400).json({
        message: "Required fields are missing",
        fields: missing
      });
    }
  }

  const fullName =
    body.fullName || body.dealerName || body.referralName;

  const username = body.username || null;
  const email = body.email;
  const mobile = body.mobile;
  const dealerName = body.dealerMapping || body.dealerName || null;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const inserted = await client.query(
      `INSERT INTO activation_requests
        (request_type, request_code, full_name, username, email,
         mobile, branch_name, dealer_name, status, remarks, data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        type,
        `${PREFIXES[type]}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        fullName,
        username,
        email,
        mobile,
        branchName || null,
        dealerName,
        status,
        remarks,
        JSON.stringify(body)
      ]
    );

    const request = inserted.rows[0];

    // Save & Approve: mark the activation request approved.
    // Existing business tables are updated only when the corresponding
    // record can be created safely with the available columns.
    if (status === "Approved" && type === "user") {
      const user = await client.query(
        `INSERT INTO users (full_name, email, password, role, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         RETURNING id`,
        [fullName, email, body.password, body.role]
      );

      await client.query(
        `UPDATE activation_requests
         SET data = data || $2::jsonb, updated_at = NOW(),
             reviewed_at = NOW()
         WHERE id = $1`,
        [request.id, JSON.stringify({ approved_user_id: user.rows[0].id })]
      );
    }

    await client.query("COMMIT");

    const saved = await pool.query(
      "SELECT * FROM activation_requests WHERE id = $1",
      [request.id]
    );

    res.status(201).json({
      message: status === "Approved"
        ? "Registration saved and approved"
        : "Registration saved successfully",
      request: saved.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

// PATCH /api/activation-center/:type/:id/approve
exports.approveRequest = asyncHandler(async (req, res) => {
  const type = getType(req);
  const id = Number(req.params.id);

  if (!type || !Number.isInteger(id) || id < 1) {
    return res.status(400).json({ message: "Invalid type or request ID" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT * FROM activation_requests
       WHERE id = $1 AND request_type = $2
       FOR UPDATE`,
      [id, type]
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Request not found" });
    }

    const request = result.rows[0];

    if (request.status !== "Pending") {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: `Request is already ${request.status}`
      });
    }

    const data = request.data || {};

    if (type === "user") {
      const exists = await client.query(
        "SELECT id FROM users WHERE email = $1 LIMIT 1",
        [request.email]
      );

      if (!exists.rows.length) {
        await client.query(
          `INSERT INTO users (full_name, email, password, role, is_active)
           VALUES ($1, $2, $3, $4, TRUE)`,
          [
            request.full_name,
            request.email,
            data.password,
            data.role
          ]
        );
      }
    } else if (type === "dealer") {
      const exists = await client.query(
        `SELECT id FROM dealers
         WHERE dealer_code = $1 OR email = $2
         LIMIT 1`,
        [data.dealerCode, request.email]
      );

      if (!exists.rows.length) {
        await client.query(
          `INSERT INTO dealers
            (dealer_code, company_name, owner_name, email, phone,
             gst_number, address, branch_name, commission_rate,
             is_active, credit_limit, kyc_status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, $10, 'Approved')`,
          [
            data.dealerCode,
            data.dealerName,
            data.contactPerson,
            request.email,
            request.mobile,
            data.gstNumber,
            data.address,
            request.branch_name,
            Number(data.commissionPercent || 0),
            Number(data.creditLimit || 0)
          ]
        );
      }
    } else if (type === "referral") {
      const exists = await client.query(
        "SELECT id FROM referrals WHERE referral_code = $1 LIMIT 1",
        [data.referralCode]
      );

      if (!exists.rows.length) {
        const dealerResult = await client.query(
          "SELECT id FROM dealers WHERE company_name = $1 LIMIT 1",
          [data.dealerMapping]
        );

        await client.query(
          `INSERT INTO referrals
            (referral_code, full_name, email, phone, is_active, dealer_id)
           VALUES ($1, $2, $3, $4, TRUE, $5)`,
          [
            data.referralCode,
            request.full_name,
            request.email,
            request.mobile,
            dealerResult.rows[0]?.id || null
          ]
        );
      }
    }

    const updated = await client.query(
      `UPDATE activation_requests
       SET status = 'Approved', reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    await client.query("COMMIT");

    res.json({
      message: "Request approved successfully",
      request: updated.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

// PATCH /api/activation-center/:type/:id/reject
exports.rejectRequest = asyncHandler(async (req, res) => {
  const type = getType(req);
  const id = Number(req.params.id);

  if (!type || !Number.isInteger(id) || id < 1) {
    return res.status(400).json({ message: "Invalid type or request ID" });
  }

  const result = await pool.query(
    `UPDATE activation_requests
     SET status = 'Rejected',
         reviewed_at = NOW(),
         updated_at = NOW()
     WHERE id = $1 AND request_type = $2 AND status = 'Pending'
     RETURNING *`,
    [id, type]
  );

  if (!result.rows.length) {
    return res.status(404).json({
      message: "Pending request not found"
    });
  }

  res.json({
    message: "Request rejected successfully",
    request: result.rows[0]
  });
});

// POST /api/activation-center/:type/bulk-approve
exports.bulkApprove = asyncHandler(async (req, res) => {
  const type = getType(req);
  const ids = req.body.ids;

  if (!type || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      message: "A valid type and non-empty ids array are required"
    });
  }

  if (!ids.every(id => Number.isInteger(Number(id)) && Number(id) > 0)) {
    return res.status(400).json({ message: "Invalid request IDs" });
  }

  const result = await pool.query(
    `UPDATE activation_requests
     SET status = 'Approved', reviewed_at = NOW(), updated_at = NOW()
     WHERE request_type = $1
       AND status = 'Pending'
       AND id = ANY($2::int[])
     RETURNING id`,
    [type, ids.map(Number)]
  );

  res.json({
    message: "Bulk approval completed",
    approvedCount: result.rowCount,
    ids: result.rows.map(row => row.id)
  });
});

// POST /api/activation-center/:type/bulk-reject
exports.bulkReject = asyncHandler(async (req, res) => {
  const type = getType(req);
  const ids = req.body.ids;

  if (!type || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      message: "A valid type and non-empty ids array are required"
    });
  }

  if (!ids.every(id => Number.isInteger(Number(id)) && Number(id) > 0)) {
    return res.status(400).json({ message: "Invalid request IDs" });
  }

  const result = await pool.query(
    `UPDATE activation_requests
     SET status = 'Rejected', reviewed_at = NOW(), updated_at = NOW()
     WHERE request_type = $1
       AND status = 'Pending'
       AND id = ANY($2::int[])
     RETURNING id`,
    [type, ids.map(Number)]
  );

  res.json({
    message: "Bulk rejection completed",
    rejectedCount: result.rowCount,
    ids: result.rows.map(row => row.id)
  });
});

// GET /api/activation-center/:type/export
exports.exportRequests = asyncHandler(async (req, res) => {
  const type = getType(req);

  if (!type) {
    return res.status(400).json({ message: "Invalid request type" });
  }

  const result = await pool.query(
    `SELECT request_code, full_name, username, email, mobile,
            branch_name, dealer_name, registration_date, status, remarks
     FROM activation_requests
     WHERE request_type = $1
     ORDER BY id DESC`,
    [type]
  );

  const headers = [
    "Request",
    "Name",
    "Username",
    "Email",
    "Mobile",
    "Branch",
    "Dealer",
    "Registration date",
    "Status",
    "Remarks"
  ];

  const escapeCsv = value => {
    const text = value == null ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(escapeCsv).join(","),
    ...result.rows.map(row => [
      row.request_code,
      row.full_name,
      row.username,
      row.email,
      row.mobile,
      row.branch_name,
      row.dealer_name,
      row.registration_date,
      row.status,
      row.remarks
    ].map(escapeCsv).join(","))
  ];

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${type}-activation.csv"`
  );
  res.send(lines.join("\r\n"));
});