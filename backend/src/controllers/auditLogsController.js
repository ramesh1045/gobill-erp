const pool = require("../config/db");

const ROLES = [
  "Super Admin",
  "Owner",
  "Manager",
  "Sales",
  "Accounts",
  "Inventory",
  "Support",
];

const MODULES = [
  "Authentication",
  "Sales / Billing",
  "Purchase",
  "Inventory",
  "Products",
  "Customers",
  "Suppliers",
  "User Management",
  "Permissions",
  "License Keys",
  "Company Settings",
  "Backup Center",
  "Notification Center",
  "Custom Add-ons",
];

const ACTIONS = [
  "Login",
  "Logout",
  "Create",
  "Update",
  "Delete",
  "Export",
  "Approve",
  "Reject",
  "Activate",
  "Deactivate",
  "Permission Change",
  "License Change",
  "Configuration Change",
];

const STATUSES = ["Success", "Failed", "Warning"];

const BRANCHES = [
  "Main Branch",
  "Pune Branch",
  "Delhi Branch",
  "Bengaluru Branch",
];

/* ---------------------------------------------------
   GET FILTER OPTIONS
--------------------------------------------------- */
/* ---------------------------------------------------
   WRITE AN AUDIT ENTRY (used by auth, backups, cron)
   Never throws: a failed audit write must not break
   the action that is being audited.
--------------------------------------------------- */
exports.createAuditLog = async ({
  user_id = null,
  user_name = null,
  user_email = null,
  role = null,
  action_type,
  module_name = null,
  record_id = null,
  description = null,
  old_data = null,
  new_data = null,
  ip_address = null,
  user_agent = null,
  status = "Success",
} = {}) => {
  try {
    await pool.query(
      `INSERT INTO audit_logs
         (user_id, user_name, user_email, role,
          action_type, action, module_name, module,
          record_id, description, old_data, new_data,
          ip_address, user_agent, status)
       VALUES ($1, $2, $3, $4, $5, $5, $6, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        user_id,
        user_name,
        user_email,
        role,
        action_type || "UNKNOWN",
        module_name,
        Number.isInteger(Number(record_id)) ? Number(record_id) : null,
        description,
        old_data ? JSON.stringify(old_data) : null,
        new_data ? JSON.stringify(new_data) : null,
        ip_address,
        user_agent,
        status,
      ]
    );
  } catch (error) {
    console.error("Audit log write failed:", error.message);
  }
};

exports.getFilterOptions = async (req, res) => {
  try {
    const usersResult = await pool.query(`
      SELECT id, full_name AS name, email
      FROM users
      ORDER BY full_name ASC
    `);

    res.json({
      users: usersResult.rows,
      roles: ROLES,
      modules: MODULES,
      actions: ACTIONS,
      statuses: STATUSES,
      branches: BRANCHES,
    });
  } catch (error) {
    console.error("Audit filter options error:", error);

    res.status(500).json({
      message: "Failed to load audit log filter options",
    });
  }
};

/* ---------------------------------------------------
   GET AUDIT STATISTICS
--------------------------------------------------- */
exports.getStatistics = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::int AS total_activities,
        COUNT(*) FILTER (
          WHERE DATE(created_at) = CURRENT_DATE
        )::int AS today,
        COUNT(*) FILTER (
          WHERE action IN ('Login', 'Logout')
        )::int AS login_activities,
        COUNT(*) FILTER (
          WHERE action IN (
            'Create',
            'Update',
            'Delete',
            'Permission Change',
            'License Change',
            'Configuration Change'
          )
        )::int AS data_changes,
        COUNT(*) FILTER (
          WHERE status = 'Failed'
        )::int AS failed_actions,
        COUNT(*) FILTER (
          WHERE module IN (
            'Authentication',
            'Permissions',
            'License Keys',
            'User Management'
          )
        )::int AS security_events
      FROM audit_logs
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Audit statistics error:", error);

    res.status(500).json({
      message: "Failed to load audit statistics",
    });
  }
};

/* ---------------------------------------------------
   GET AUDIT LOGS
--------------------------------------------------- */
exports.getAuditLogs = async (req, res) => {
  try {
    const {
      search = "",
      user = "",
      role = "",
      module = "",
      action = "",
      status = "",
      branch = "",
      from = "",
      to = "",
      sort = "newest",
    } = req.query;

    const values = [];
    const conditions = [];

    let index = 1;

    /* Search:
       Log ID
       User
       Action
       Record ID
       IP Address
    */
    if (search.trim()) {
      values.push(`%${search.trim()}%`);

      conditions.push(`
        (
          log_id ILIKE $${index}
          OR user_name ILIKE $${index}
          OR user_email ILIKE $${index}
          OR action ILIKE $${index}
          OR record_id ILIKE $${index}
          OR ip_address ILIKE $${index}
        )
      `);

      index++;
    }

    if (user) {
      values.push(user);
      conditions.push(`user_name = $${index}`);
      index++;
    }

    if (role) {
      values.push(role);
      conditions.push(`role = $${index}`);
      index++;
    }

    if (module) {
      values.push(module);
      conditions.push(`module = $${index}`);
      index++;
    }

    if (action) {
      values.push(action);
      conditions.push(`action = $${index}`);
      index++;
    }

    if (status) {
      values.push(status);
      conditions.push(`status = $${index}`);
      index++;
    }

    if (branch) {
      values.push(branch);
      conditions.push(`branch = $${index}`);
      index++;
    }

    if (from) {
      values.push(from);
      conditions.push(`DATE(created_at) >= $${index}`);
      index++;
    }

    if (to) {
      values.push(to);
      conditions.push(`DATE(created_at) <= $${index}`);
      index++;
    }

    const whereClause =
      conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const orderBy =
      sort === "oldest"
        ? "created_at ASC"
        : "created_at DESC";

    const query = `
      SELECT
        id,
        log_id,
        user_name,
        user_email,
        role,
        action,
        module,
        record_id,
        ip_address,
        device_hash,
        branch,
        created_at,
        status,
        description
      FROM audit_logs
      ${whereClause}
      ORDER BY ${orderBy}
    `;

    const result = await pool.query(query, values);

    res.json({
      count: result.rows.length,
      logs: result.rows,
    });
  } catch (error) {
    console.error("Get audit logs error:", error);

    res.status(500).json({
      message: "Failed to load audit logs",
    });
  }
};

/* ---------------------------------------------------
   GET SINGLE AUDIT LOG
--------------------------------------------------- */
exports.getAuditLogById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        id,
        log_id,
        user_name,
        user_email,
        role,
        action,
        module,
        record_id,
        ip_address,
        device_hash,
        branch,
        created_at,
        status,
        description,
        previous_value,
        new_value
      FROM audit_logs
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Audit log not found",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Get audit log error:", error);

    res.status(500).json({
      message: "Failed to load audit log",
    });
  }
};

/* ---------------------------------------------------
   EXPORT AUDIT LOGS
--------------------------------------------------- */
exports.exportAuditLogs = async (req, res) => {
  try {
    const {
      search = "",
      user = "",
      role = "",
      module = "",
      action = "",
      status = "",
      branch = "",
      from = "",
      to = "",
    } = req.query;

    const values = [];
    const conditions = [];

    let index = 1;

    if (search.trim()) {
      values.push(`%${search.trim()}%`);

      conditions.push(`
        (
          log_id ILIKE $${index}
          OR user_name ILIKE $${index}
          OR user_email ILIKE $${index}
          OR action ILIKE $${index}
          OR record_id ILIKE $${index}
          OR ip_address ILIKE $${index}
        )
      `);

      index++;
    }

    if (user) {
      values.push(user);
      conditions.push(`user_name = $${index}`);
      index++;
    }

    if (role) {
      values.push(role);
      conditions.push(`role = $${index}`);
      index++;
    }

    if (module) {
      values.push(module);
      conditions.push(`module = $${index}`);
      index++;
    }

    if (action) {
      values.push(action);
      conditions.push(`action = $${index}`);
      index++;
    }

    if (status) {
      values.push(status);
      conditions.push(`status = $${index}`);
      index++;
    }

    if (branch) {
      values.push(branch);
      conditions.push(`branch = $${index}`);
      index++;
    }

    if (from) {
      values.push(from);
      conditions.push(`DATE(created_at) >= $${index}`);
      index++;
    }

    if (to) {
      values.push(to);
      conditions.push(`DATE(created_at) <= $${index}`);
      index++;
    }

    const whereClause =
      conditions.length > 0
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const result = await pool.query(
      `
      SELECT
        log_id,
        user_name,
        user_email,
        role,
        action,
        module,
        record_id,
        ip_address,
        device_hash,
        created_at,
        status
      FROM audit_logs
      ${whereClause}
      ORDER BY created_at DESC
      `,
      values
    );

    let csv =
      "Log ID,User,Role,Action,Module,Record ID,IP Address,Device Hash,Date & Time,Status\n";

    for (const row of result.rows) {
      csv += [
        row.log_id,
        row.user_name,
        row.role,
        row.action,
        row.module,
        row.record_id || "",
        row.ip_address || "",
        row.device_hash || "",
        row.created_at,
        row.status,
      ]
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(",");

      csv += "\n";
    }

    res.setHeader(
      "Content-Type",
      "text/csv; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="audit-logs.csv"'
    );

    res.send(csv);
  } catch (error) {
    console.error("Export audit logs error:", error);

    res.status(500).json({
      message: "Failed to export audit logs",
    });
  }
};