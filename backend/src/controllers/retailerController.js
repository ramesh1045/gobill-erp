
const pool = require("../config/db");

// GET /api/retailers?search=&status=
exports.getRetailers = async (req, res) => {
  try {
    const { search = "", status = "" } = req.query;

    const result = await pool.query(
      `SELECT id, retailer_code, retailer_name, mobile_number, email,
              city, state, referral_code, branch, status
       FROM public.retailers
       WHERE (
         $1 = '' OR retailer_code ILIKE '%' || $1 || '%'
         OR retailer_name ILIKE '%' || $1 || '%'
         OR mobile_number ILIKE '%' || $1 || '%'
       )
       AND ($2 = '' OR status = $2)
       ORDER BY id`,
      [search, status]
    );

    const stats = await pool.query(`
      SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE status = 'Active')::int AS active,
             COALESCE((
               SELECT SUM(wallet_balance) FROM public.retailers
             ), 0) AS wallet_balance,
             COALESCE((
               SELECT SUM(amount) FROM public.retailer_commission_history
               WHERE status = 'Pending'
             ), 0) AS pending_commission
      FROM public.retailers
    `);

    res.json({ stats: stats.rows[0], retailers: result.rows });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch retailers", error: error.message });
  }
};

// GET /api/retailers/:id
exports.getRetailer = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM public.retailers WHERE id = $1`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Retailer not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch retailer", error: error.message });
  }
};

// POST /api/retailers
exports.createRetailer = async (req, res) => {
  const {
    retailer_name, mobile_number, email, city, state,
    gst_number, pan_number, referral_code, branch, status, address
  } = req.body;

  if (!retailer_name || !mobile_number || !email) {
    return res.status(400).json({
      message: "Retailer Name, Mobile Number and Email are required"
    });
  }

  if (!/^\d{10}$/.test(String(mobile_number))) {
    return res.status(400).json({ message: "Mobile Number must be 10 digits" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const inserted = await client.query(
      `INSERT INTO public.retailers
       (retailer_code, retailer_name, mobile_number, email, city, state,
        gst_number, pan_number, referral_code, branch, status, address)
       VALUES ('TMP-' || nextval(pg_get_serial_sequence('public.retailers', 'id'))::text, $1, $2, $3, $4, $5,
               $6, $7, $8, $9, $10, $11)
       RETURNING id`,
      [
        retailer_name.trim(), String(mobile_number), email.trim(),
        city || null, state || null, gst_number || null, pan_number || null,
        referral_code || null, branch || null, status || "Active", address || null
      ]
    );

    const id = inserted.rows[0].id;
    const retailerCode = `RT-${1000 + id}`;
    const finalReferralCode = referral_code || `RET${1000 + id}`;

    const result = await client.query(
      `UPDATE public.retailers
       SET retailer_code = $1, referral_code = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [retailerCode, finalReferralCode, id]
    );

    await client.query("COMMIT");
    res.status(201).json({
      message: "Retailer created successfully",
      retailer: result.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ message: "Unable to create retailer", error: error.message });
  } finally {
    client.release();
  }
};

// PUT /api/retailers/:id
exports.updateRetailer = async (req, res) => {
  const {
    retailer_name, mobile_number, email, city, state,
    gst_number, pan_number, referral_code, branch, status, address
  } = req.body;

  if (!retailer_name || !mobile_number || !email) {
    return res.status(400).json({
      message: "Retailer Name, Mobile Number and Email are required"
    });
  }

  if (!["Active", "Inactive"].includes(status || "Active")) {
    return res.status(400).json({ message: "Status must be Active or Inactive" });
  }

  try {
    const result = await pool.query(
      `UPDATE public.retailers
       SET retailer_name = $1, mobile_number = $2, email = $3,
           city = $4, state = $5, gst_number = $6, pan_number = $7,
           referral_code = $8, branch = $9, status = $10, address = $11,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $12
       RETURNING *`,
      [
        retailer_name.trim(), String(mobile_number), email.trim(),
        city || null, state || null, gst_number || null, pan_number || null,
        referral_code || null, branch || null, status || "Active",
        address || null, req.params.id
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: "Retailer not found" });
    }

    res.json({ message: "Retailer updated successfully", retailer: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: "Unable to update retailer", error: error.message });
  }
};

// DELETE /api/retailers/:id
exports.deleteRetailer = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const exists = await client.query(
      "SELECT id FROM public.retailers WHERE id = $1 FOR UPDATE",
      [req.params.id]
    );

    if (!exists.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Retailer not found" });
    }

    // Remove only this retailer's records from the new retailer_* tables.
    await client.query("DELETE FROM public.retailer_referral_history WHERE retailer_id = $1", [req.params.id]);
    await client.query("DELETE FROM public.retailer_wallet_transactions WHERE retailer_id = $1", [req.params.id]);
    await client.query("DELETE FROM public.retailer_commission_history WHERE retailer_id = $1", [req.params.id]);
    await client.query("DELETE FROM public.retailer_targets WHERE retailer_id = $1", [req.params.id]);
    await client.query("DELETE FROM public.retailer_incentive_history WHERE retailer_id = $1", [req.params.id]);
    await client.query("DELETE FROM public.retailers WHERE id = $1", [req.params.id]);

    await client.query("COMMIT");
    res.json({ message: "Retailer deleted successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ message: "Unable to delete retailer", error: error.message });
  } finally {
    client.release();
  }
};

// GET /api/retailers/referrals
exports.getReferrals = async (req, res) => {
  try {
    const codes = await pool.query(`
      SELECT r.id, r.retailer_name, r.referral_code,
             COUNT(h.id)::int AS referral_count,
             COALESCE(SUM(h.reward), 0) AS total_reward
      FROM public.retailers r
      LEFT JOIN public.retailer_referral_history h ON h.retailer_id = r.id
      GROUP BY r.id
      ORDER BY r.id
    `);

    const history = await pool.query(`
      SELECT h.id, h.referral_date AS date, h.referral_code,
             h.referred_name AS referred, h.reward,
             r.retailer_name
      FROM public.retailer_referral_history h
      JOIN public.retailers r ON r.id = h.retailer_id
      ORDER BY h.referral_date DESC, h.id DESC
    `);

    res.json({ codes: codes.rows, history: history.rows });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch referrals", error: error.message });
  }
};

// POST /api/retailers/:id/referrals
exports.addReferral = async (req, res) => {
  const { referred_name, reward = 0, referral_date } = req.body;

  if (!referred_name) {
    return res.status(400).json({ message: "Referred name is required" });
  }

  try {
    const retailer = await pool.query(
      "SELECT referral_code FROM public.retailers WHERE id = $1",
      [req.params.id]
    );

    if (!retailer.rowCount) {
      return res.status(404).json({ message: "Retailer not found" });
    }

    const result = await pool.query(
      `INSERT INTO public.retailer_referral_history
       (retailer_id, referral_code, referred_name, reward, referral_date)
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE))
       RETURNING *`,
      [req.params.id, retailer.rows[0].referral_code, referred_name, reward, referral_date || null]
    );

    res.status(201).json({ message: "Referral added successfully", referral: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: "Unable to add referral", error: error.message });
  }
};

// GET /api/retailers/wallet
exports.getWallets = async (req, res) => {
  try {
    const balances = await pool.query(`
      SELECT id, retailer_code, retailer_name, wallet_balance
      FROM public.retailers ORDER BY id
    `);

    const history = await pool.query(`
      SELECT t.id, t.transaction_date AS date, r.retailer_code,
             t.transaction_type AS type, t.amount, t.status, t.note
      FROM public.retailer_wallet_transactions t
      JOIN public.retailers r ON r.id = t.retailer_id
      ORDER BY t.transaction_date DESC, t.id DESC
    `);

    res.json({ balances: balances.rows, history: history.rows });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch wallet data", error: error.message });
  }
};

// POST /api/retailers/:id/wallet
// Body: { "type": "Credit", "amount": 500, "note": "Commission Jun" }
exports.walletTransaction = async (req, res) => {
  const { type, amount, note = "" } = req.body;
  const value = Number(amount);

  if (!["Credit", "Debit"].includes(type) || !Number.isFinite(value) || value <= 0) {
    return res.status(400).json({
      message: "Type must be Credit or Debit and amount must be greater than zero"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const found = await client.query(
      "SELECT wallet_balance FROM public.retailers WHERE id = $1 FOR UPDATE",
      [req.params.id]
    );

    if (!found.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Retailer not found" });
    }

    const current = Number(found.rows[0].wallet_balance);
    if (type === "Debit" && current < value) {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "Insufficient wallet balance" });
    }

    const delta = type === "Credit" ? value : -value;

    await client.query(
      "UPDATE public.retailers SET wallet_balance = wallet_balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
      [delta, req.params.id]
    );

    const transaction = await client.query(
      `INSERT INTO public.retailer_wallet_transactions
       (retailer_id, transaction_type, amount, status, note)
       VALUES ($1, $2, $3, 'Paid', $4) RETURNING *`,
      [req.params.id, type, value, note]
    );

    await client.query("COMMIT");
    res.status(201).json({
      message: `Wallet ${type.toLowerCase()} successful`,
      transaction: transaction.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ message: "Unable to update wallet", error: error.message });
  } finally {
    client.release();
  }
};

// GET /api/retailers/commission
exports.getCommission = async (req, res) => {
  try {
    const rules = await pool.query(
      "SELECT * FROM public.retailer_commission_rules ORDER BY id"
    );

    const history = await pool.query(`
      SELECT h.id, r.retailer_code, h.period, h.amount, h.status
      FROM public.retailer_commission_history h
      JOIN public.retailers r ON r.id = h.retailer_id
      ORDER BY h.id DESC
    `);

    res.json({ rules: rules.rows, history: history.rows });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch commission data", error: error.message });
  }
};

// POST /api/retailers/commission/rules
exports.addCommissionRule = async (req, res) => {
  const { rule_name, rate = 0, min_sale = 0 } = req.body;

  if (!rule_name || !Number.isFinite(Number(rate)) || !Number.isFinite(Number(min_sale)) ||
      Number(rate) < 0 || Number(min_sale) < 0) {
    return res.status(400).json({ message: "Valid rule name, rate and min sale are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO public.retailer_commission_rules (rule_name, rate, min_sale)
       VALUES ($1, $2, $3) RETURNING *`,
      [rule_name.trim(), rate, min_sale]
    );

    res.status(201).json({ message: "Commission rule added successfully", rule: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: "Unable to add commission rule", error: error.message });
  }
};

// GET /api/retailers/targets
exports.getTargets = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.id, r.retailer_code, r.retailer_name,
             t.period, t.target_amount, t.achieved_amount,
             CASE WHEN t.target_amount = 0 THEN 0
                  ELSE ROUND(t.achieved_amount * 100 / t.target_amount, 2)
             END AS achievement_percentage
      FROM public.retailer_targets t
      JOIN public.retailers r ON r.id = t.retailer_id
      ORDER BY t.id DESC
    `);

    res.json({ targets: result.rows });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch targets", error: error.message });
  }
};

// POST /api/retailers/targets
// Body: { "retailer_code": "RT-1001", "period": "Monthly", "target_amount": 100000 }
exports.addTarget = async (req, res) => {
  const { retailer_code, period, target_amount } = req.body;

  if (!retailer_code || !period || !Number.isFinite(Number(target_amount)) ||
      Number(target_amount) < 0) {
    return res.status(400).json({
      message: "Retailer ID, period and valid target amount are required"
    });
  }

  try {
    const retailer = await pool.query(
      "SELECT id FROM public.retailers WHERE retailer_code = $1",
      [retailer_code.trim()]
    );

    if (!retailer.rowCount) {
      return res.status(404).json({ message: "Retailer ID not found" });
    }

    const result = await pool.query(
      `INSERT INTO public.retailer_targets (retailer_id, period, target_amount)
       VALUES ($1, $2, $3) RETURNING *`,
      [retailer.rows[0].id, period, target_amount]
    );

    res.status(201).json({ message: "Target added successfully", target: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: "Unable to add target", error: error.message });
  }
};

// GET /api/retailers/incentives
exports.getIncentives = async (req, res) => {
  try {
    const rules = await pool.query(
      "SELECT * FROM public.retailer_incentive_rules ORDER BY id"
    );

    const history = await pool.query(`
      SELECT h.id, h.incentive_date AS date, r.retailer_code,
             h.rule_name, h.amount, h.status
      FROM public.retailer_incentive_history h
      JOIN public.retailers r ON r.id = h.retailer_id
      ORDER BY h.incentive_date DESC, h.id DESC
    `);

    res.json({ rules: rules.rows, history: history.rows });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch incentive data", error: error.message });
  }
};

// POST /api/retailers/incentives/rules
exports.addIncentiveRule = async (req, res) => {
  const { rule_name, threshold, reward } = req.body;

  if (!rule_name || !Number.isFinite(Number(threshold)) ||
      !Number.isFinite(Number(reward)) || Number(threshold) < 0 || Number(reward) < 0) {
    return res.status(400).json({
      message: "Rule name, threshold and reward are required"
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO public.retailer_incentive_rules (rule_name, threshold, reward)
       VALUES ($1, $2, $3) RETURNING *`,
      [rule_name.trim(), threshold, reward]
    );

    res.status(201).json({ message: "Incentive rule added successfully", rule: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: "Unable to add incentive rule", error: error.message });
  }
};
