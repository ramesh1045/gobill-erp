
const pool = require("../config/db");

const PERIODS = ["Monthly", "Quarterly", "Annual"];
const ACTIVE_STATUSES = ["Active", "Inactive"];
const PLAN_STATUSES = ["Pending", "Completed", "Cancelled"];
const INCENTIVE_STATUSES = ["Pending", "Paid"];

const fail = (res, message) =>
  res.status(400).json({ message });

const serverError = (res, error, label) => {
  console.error(`${label}:`, error);
  return res.status(500).json({ message: `${label} failed.` });
};

const validId = (id) => Number.isInteger(Number(id)) && Number(id) > 0;
const nonNegative = (value) =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0;

// ======================================================
// 1. SALES EXECUTIVE
// ======================================================

// GET /executives
exports.getExecutives = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM sales_executives
       ORDER BY id DESC`
    );
    res.json({ count: result.rowCount, executives: result.rows });
  } catch (e) {
    serverError(res, e, "Get executives");
  }
};

// POST /executives
exports.createExecutive = async (req, res) => {
  try {
    const { executive_name, phone, email, status = "Active" } = req.body;

    if (typeof executive_name !== "string" || !executive_name.trim()) {
      return fail(res, "Executive name is required.");
    }
    if (!ACTIVE_STATUSES.includes(status)) {
      return fail(res, "Status must be Active or Inactive.");
    }

    const result = await pool.query(
      `INSERT INTO sales_executives
       (executive_name, phone, email, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [executive_name.trim(), phone || null, email || null, status]
    );

    res.status(201).json({
      message: "Sales executive created successfully.",
      executive: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "Create executive");
  }
};

// PUT /executives/:id
exports.updateExecutive = async (req, res) => {
  try {
    const { id } = req.params;
    const { executive_name, phone, email, status } = req.body;

    if (!validId(id)) return fail(res, "Invalid executive ID.");
    if (typeof executive_name !== "string" || !executive_name.trim()) {
      return fail(res, "Executive name is required.");
    }
    if (!ACTIVE_STATUSES.includes(status)) {
      return fail(res, "Status must be Active or Inactive.");
    }

    const result = await pool.query(
      `UPDATE sales_executives
       SET executive_name = $1, phone = $2, email = $3, status = $4
       WHERE id = $5 RETURNING *`,
      [executive_name.trim(), phone || null, email || null, status, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Executive not found." });
    }
    res.json({ message: "Executive updated successfully.", executive: result.rows[0] });
  } catch (e) {
    serverError(res, e, "Update executive");
  }
};

// DELETE /executives/:id
exports.deleteExecutive = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, "Invalid executive ID.");

    const result = await pool.query(
      "DELETE FROM sales_executives WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Executive not found." });
    }
    res.json({ message: "Executive deleted successfully." });
  } catch (e) {
    serverError(res, e, "Delete executive");
  }
};

// ======================================================
// 2. TERRITORY
// ======================================================

// GET /territories
exports.getTerritories = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM sales_territories ORDER BY id DESC"
    );
    res.json({ count: result.rowCount, territories: result.rows });
  } catch (e) {
    serverError(res, e, "Get territories");
  }
};

// POST /territories
exports.createTerritory = async (req, res) => {
  try {
    const { territory_name, city, state, executive_name, notes } = req.body;

    if (typeof territory_name !== "string" || !territory_name.trim()) {
      return fail(res, "Territory name is required.");
    }

    const result = await pool.query(
      `INSERT INTO sales_territories
       (territory_name, city, state, executive_name, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        territory_name.trim(),
        city || null,
        state || null,
        executive_name || null,
        notes || null
      ]
    );

    res.status(201).json({
      message: "Territory created successfully.",
      territory: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "Create territory");
  }
};

// PUT /territories/:id
exports.updateTerritory = async (req, res) => {
  try {
    const { id } = req.params;
    const { territory_name, city, state, executive_name, notes } = req.body;

    if (!validId(id)) return fail(res, "Invalid territory ID.");
    if (typeof territory_name !== "string" || !territory_name.trim()) {
      return fail(res, "Territory name is required.");
    }

    const result = await pool.query(
      `UPDATE sales_territories
       SET territory_name = $1, city = $2, state = $3,
           executive_name = $4, notes = $5
       WHERE id = $6 RETURNING *`,
      [
        territory_name.trim(),
        city || null,
        state || null,
        executive_name || null,
        notes || null,
        id
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Territory not found." });
    }
    res.json({ message: "Territory updated successfully.", territory: result.rows[0] });
  } catch (e) {
    serverError(res, e, "Update territory");
  }
};

// DELETE /territories/:id
exports.deleteTerritory = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, "Invalid territory ID.");

    const result = await pool.query(
      "DELETE FROM sales_territories WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Territory not found." });
    }
    res.json({ message: "Territory deleted successfully." });
  } catch (e) {
    serverError(res, e, "Delete territory");
  }
};

// ======================================================
// 3. DAILY PLAN
// ======================================================

// GET /plans
exports.getPlans = async (req, res) => {
  try {
    const { executive_name, plan_date, status } = req.query;
    const where = [];
    const values = [];

    if (executive_name) {
      values.push(executive_name);
      where.push(`executive_name = $${values.length}`);
    }
    if (plan_date) {
      values.push(plan_date);
      where.push(`plan_date = $${values.length}`);
    }
    if (status) {
      values.push(status);
      where.push(`status = $${values.length}`);
    }

    const result = await pool.query(
      `SELECT * FROM sales_daily_plans
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY plan_date DESC, id DESC`,
      values
    );
    res.json({ count: result.rowCount, plans: result.rows });
  } catch (e) {
    serverError(res, e, "Get daily plans");
  }
};

// POST /plans
exports.createPlan = async (req, res) => {
  try {
    const {
      executive_name, plan_date, objective,
      planned_visits = 0, planned_sales = 0,
      notes, status = "Pending"
    } = req.body;

    if (!executive_name || !plan_date) {
      return fail(res, "Executive name and plan date are required.");
    }
    if (!Number.isInteger(Number(planned_visits)) || Number(planned_visits) < 0) {
      return fail(res, "Planned visits must be a non-negative whole number.");
    }
    if (!nonNegative(planned_sales)) {
      return fail(res, "Planned sales must be a non-negative number.");
    }
    if (!PLAN_STATUSES.includes(status)) {
      return fail(res, "Invalid plan status.");
    }

    const result = await pool.query(
      `INSERT INTO sales_daily_plans
       (executive_name, plan_date, objective, planned_visits,
        planned_sales, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        executive_name, plan_date, objective || null,
        Number(planned_visits), Number(planned_sales),
        notes || null, status
      ]
    );

    res.status(201).json({
      message: "Daily plan created successfully.",
      plan: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "Create daily plan");
  }
};

// PUT /plans/:id
exports.updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      executive_name, plan_date, objective,
      planned_visits, planned_sales, notes, status
    } = req.body;

    if (!validId(id)) return fail(res, "Invalid plan ID.");
    if (!executive_name || !plan_date) {
      return fail(res, "Executive name and plan date are required.");
    }
    if (!Number.isInteger(Number(planned_visits)) || Number(planned_visits) < 0) {
      return fail(res, "Planned visits must be a non-negative whole number.");
    }
    if (!nonNegative(planned_sales)) {
      return fail(res, "Planned sales must be a non-negative number.");
    }
    if (!PLAN_STATUSES.includes(status)) {
      return fail(res, "Invalid plan status.");
    }

    const result = await pool.query(
      `UPDATE sales_daily_plans
       SET executive_name = $1, plan_date = $2, objective = $3,
           planned_visits = $4, planned_sales = $5, notes = $6, status = $7
       WHERE id = $8 RETURNING *`,
      [
        executive_name, plan_date, objective || null,
        Number(planned_visits), Number(planned_sales),
        notes || null, status, id
      ]
    );

    if (!result.rowCount) return res.status(404).json({ message: "Plan not found." });
    res.json({ message: "Daily plan updated successfully.", plan: result.rows[0] });
  } catch (e) {
    serverError(res, e, "Update daily plan");
  }
};

// DELETE /plans/:id
exports.deletePlan = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, "Invalid plan ID.");

    const result = await pool.query(
      "DELETE FROM sales_daily_plans WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) return res.status(404).json({ message: "Plan not found." });
    res.json({ message: "Daily plan deleted successfully." });
  } catch (e) {
    serverError(res, e, "Delete daily plan");
  }
};

// ======================================================
// 4. GPS ATTENDANCE
// ======================================================

// GET /attendance
exports.getAttendance = async (req, res) => {
  try {
    const { executive_name, attendance_date } = req.query;
    const where = [];
    const values = [];

    if (executive_name) {
      values.push(executive_name);
      where.push(`executive_name = $${values.length}`);
    }
    if (attendance_date) {
      values.push(attendance_date);
      where.push(`attendance_date = $${values.length}`);
    }

    const result = await pool.query(
      `SELECT * FROM sales_gps_attendance
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY attendance_date DESC, id DESC`,
      values
    );

    res.json({ count: result.rowCount, attendance: result.rows });
  } catch (e) {
    serverError(res, e, "Get GPS attendance");
  }
};

// POST /attendance/check-in
exports.checkIn = async (req, res) => {
  try {
    const { executive_name, latitude, longitude, notes } = req.body;

    if (!executive_name || latitude === undefined || longitude === undefined) {
      return fail(res, "Executive name, latitude, and longitude are required.");
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
        !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return fail(res, "Invalid GPS coordinates.");
    }

    const result = await pool.query(
      `INSERT INTO sales_gps_attendance
       (executive_name, attendance_date, check_in_at,
        check_in_latitude, check_in_longitude, notes)
       VALUES ($1, CURRENT_DATE, CURRENT_TIMESTAMP, $2, $3, $4)
       RETURNING *`,
      [executive_name, lat, lng, notes || null]
    );

    res.status(201).json({
      message: "GPS check-in recorded successfully.",
      attendance: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "GPS check-in");
  }
};

// POST /attendance/:id/check-out
exports.checkOut = async (req, res) => {
  try {
    const { id } = req.params;
    const { latitude, longitude } = req.body;

    if (!validId(id)) return fail(res, "Invalid attendance ID.");
    if (latitude === undefined || longitude === undefined) {
      return fail(res, "Latitude and longitude are required.");
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
        !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return fail(res, "Invalid GPS coordinates.");
    }

    const result = await pool.query(
      `UPDATE sales_gps_attendance
       SET check_out_at = CURRENT_TIMESTAMP,
           check_out_latitude = $1,
           check_out_longitude = $2
       WHERE id = $3 AND check_out_at IS NULL
       RETURNING *`,
      [lat, lng, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        message: "Attendance not found or check-out already recorded."
      });
    }

    res.json({
      message: "GPS check-out recorded successfully.",
      attendance: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "GPS check-out");
  }
};

// ======================================================
// 5. TARGET
// ======================================================

// GET /targets
exports.getTargets = async (req, res) => {
  try {
    const { period, executive, search } = req.query;
    const where = [];
    const values = [];

    if (period) {
      if (!PERIODS.includes(period)) return fail(res, "Invalid target period.");
      values.push(period);
      where.push(`period = $${values.length}`);
    }
    if (executive) {
      values.push(executive);
      where.push(`executive = $${values.length}`);
    }
    if (search) {
      values.push(`%${search}%`);
      where.push(`executive ILIKE $${values.length}`);
    }

    const result = await pool.query(
      `SELECT *, CASE WHEN target_amount = 0 THEN 0
          ELSE ROUND(achieved_amount * 100 / target_amount, 2)
        END AS achievement_percentage
       FROM sales_targets
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY id DESC`,
      values
    );

    res.json({ count: result.rowCount, targets: result.rows });
  } catch (e) {
    serverError(res, e, "Get targets");
  }
};

// POST /targets
exports.createTarget = async (req, res) => {
  try {
    const {
      executive, period, target_amount, achieved_amount = 0
    } = req.body;

    if (typeof executive !== "string" || !executive.trim() ||
        !period || target_amount === undefined) {
      return fail(res, "Executive, Period, and Target are required.");
    }
    if (!PERIODS.includes(period)) return fail(res, "Invalid target period.");
    if (!nonNegative(target_amount) || !nonNegative(achieved_amount)) {
      return fail(res, "Target and Achieved must be non-negative numbers.");
    }

    const result = await pool.query(
      `INSERT INTO sales_targets
       (executive, period, target_amount, achieved_amount)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [executive.trim(), period, Number(target_amount), Number(achieved_amount)]
    );

    res.status(201).json({
      message: "Sales target created successfully.",
      target: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "Create target");
  }
};

// PUT /targets/:id
exports.updateTarget = async (req, res) => {
  try {
    const { id } = req.params;
    const { executive, period, target_amount, achieved_amount } = req.body;

    if (!validId(id)) return fail(res, "Invalid target ID.");
    if (typeof executive !== "string" || !executive.trim() ||
        !PERIODS.includes(period) ||
        !nonNegative(target_amount) || !nonNegative(achieved_amount)) {
      return fail(res, "Enter valid Executive, Period, Target, and Achieved values.");
    }

    const result = await pool.query(
      `UPDATE sales_targets
       SET executive = $1, period = $2, target_amount = $3,
           achieved_amount = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 RETURNING *`,
      [executive.trim(), period, Number(target_amount), Number(achieved_amount), id]
    );

    if (!result.rowCount) return res.status(404).json({ message: "Target not found." });
    res.json({ message: "Target updated successfully.", target: result.rows[0] });
  } catch (e) {
    serverError(res, e, "Update target");
  }
};

// DELETE /targets/:id
exports.deleteTarget = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, "Invalid target ID.");

    const result = await pool.query(
      "DELETE FROM sales_targets WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) return res.status(404).json({ message: "Target not found." });
    res.json({ message: "Target deleted successfully." });
  } catch (e) {
    serverError(res, e, "Delete target");
  }
};

// GET /targets/summary
exports.getTargetSummary = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT period,
              COALESCE(SUM(target_amount), 0) AS total_target,
              COALESCE(SUM(achieved_amount), 0) AS total_achieved,
              COUNT(*) AS records,
              CASE WHEN COALESCE(SUM(target_amount), 0) = 0 THEN 0
                   ELSE ROUND(SUM(achieved_amount) * 100 /
                              SUM(target_amount), 2)
              END AS achievement_percentage
       FROM sales_targets
       GROUP BY period
       ORDER BY CASE period
         WHEN 'Monthly' THEN 1
         WHEN 'Quarterly' THEN 2
         WHEN 'Annual' THEN 3
       END`
    );

    res.json({ summary: result.rows });
  } catch (e) {
    serverError(res, e, "Target summary");
  }
};

// ======================================================
// 6. INCENTIVE
// ======================================================

// GET /incentives
exports.getIncentives = async (req, res) => {
  try {
    const { status, executive, period } = req.query;
    const where = [];
    const values = [];

    if (status) {
      if (!INCENTIVE_STATUSES.includes(status)) {
        return fail(res, "Status must be Pending or Paid.");
      }
      values.push(status);
      where.push(`status = $${values.length}`);
    }
    if (executive) {
      values.push(executive);
      where.push(`executive = $${values.length}`);
    }
    if (period) {
      values.push(period);
      where.push(`period = $${values.length}`);
    }

    const result = await pool.query(
      `SELECT * FROM sales_incentives
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY id DESC`,
      values
    );

    res.json({ count: result.rowCount, incentives: result.rows });
  } catch (e) {
    serverError(res, e, "Get incentives");
  }
};

// POST /incentives
exports.createIncentive = async (req, res) => {
  try {
    const {
      executive, period, sales_amount,
      incentive_percent, rule_note, status = "Pending"
    } = req.body;

    if (!executive || !period ||
        !nonNegative(sales_amount) ||
        !nonNegative(incentive_percent)) {
      return fail(res, "Executive, Period, Sales, and Incentive % are required.");
    }
    if (!INCENTIVE_STATUSES.includes(status)) {
      return fail(res, "Status must be Pending or Paid.");
    }

    const sales = Number(sales_amount);
    const percent = Number(incentive_percent);
    const amount = Math.round((sales * percent / 100) * 100) / 100;

    const result = await pool.query(
      `INSERT INTO sales_incentives
       (executive, period, sales_amount, incentive_percent,
        rule_note, amount, status, paid_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7,
               CASE WHEN $7 = 'Paid' THEN CURRENT_TIMESTAMP ELSE NULL END)
       RETURNING *`,
      [executive, period, sales, percent, rule_note || null, amount, status]
    );

    res.status(201).json({
      message: "Incentive calculated successfully.",
      incentive: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "Create incentive");
  }
};

// PATCH /incentives/:id/mark-paid
exports.markIncentivePaid = async (req, res) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return fail(res, "Invalid incentive ID.");

    const result = await pool.query(
      `UPDATE sales_incentives
       SET status = 'Paid', paid_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'Pending'
       RETURNING *`,
      [id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        message: "Pending incentive not found or already paid."
      });
    }

    res.json({
      message: "Incentive marked as paid.",
      incentive: result.rows[0]
    });
  } catch (e) {
    serverError(res, e, "Mark incentive paid");
  }
};

// GET /incentives/summary
exports.getIncentiveSummary = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         COALESCE(SUM(amount), 0) AS total_incentives,
         COALESCE(SUM(amount) FILTER (WHERE status = 'Paid'), 0) AS paid,
         COALESCE(SUM(amount) FILTER (WHERE status = 'Pending'), 0) AS pending,
         COUNT(*) AS records
       FROM sales_incentives`
    );

    res.json({ summary: result.rows[0] });
  } catch (e) {
    serverError(res, e, "Incentive summary");
  }
};

// DELETE /incentives/:id
exports.deleteIncentive = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, "Invalid incentive ID.");

    const result = await pool.query(
      "DELETE FROM sales_incentives WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Incentive not found." });
    }
    res.json({ message: "Incentive deleted successfully." });
  } catch (e) {
    serverError(res, e, "Delete incentive");
  }
};
