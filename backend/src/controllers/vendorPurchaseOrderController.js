const pool = require("../config/db");

const STATUSES = [
  "Pending",
  "Accepted",
  "Rejected",
  "Delivered",
  "Closed"
];

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// GET /api/vendor-purchase-orders/dropdowns
exports.getDropdowns = asyncHandler(async (req, res) => {
  const [vendors, branches, products] = await Promise.all([
    pool.query("SELECT name FROM suppliers ORDER BY name"),
    pool.query("SELECT name FROM warehouses ORDER BY name"),
    pool.query("SELECT name FROM products ORDER BY name")
  ]);

  res.json({
    vendors: vendors.rows.map((r) => r.name),
    branches: branches.rows.map((r) => r.name),
    products: products.rows.map((r) => r.name),
    statuses: STATUSES
  });
});

// GET /api/vendor-purchase-orders
exports.getAll = asyncHandler(async (req, res) => {
  const {
    search = "",
    status = "",
    fromDate = "",
    toDate = ""
  } = req.query;

  const conditions = [];
  const values = [];

  if (search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(
      `(reference ILIKE $${values.length}
        OR vendor ILIKE $${values.length}
        OR branch ILIKE $${values.length})`
    );
  }

  if (status && status !== "All statuses") {
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    values.push(status);
    conditions.push(`status = $${values.length}`);
  }

  if (fromDate) {
    values.push(fromDate);
    conditions.push(`order_date >= $${values.length}::date`);
  }

  if (toDate) {
    values.push(toDate);
    conditions.push(`order_date <= $${values.length}::date`);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const result = await pool.query(
    `SELECT
       id,
       reference,
       vendor,
       branch,
       order_date,
       expected_date,
       items,
       amount,
       status,
       notes
     FROM public.purchase_orders
     ${where}
     ORDER BY id DESC`,
    values
  );

  res.json(result.rows);
});

// GET /api/vendor-purchase-orders/:id
exports.getById = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT id, reference, vendor, branch, order_date,
            expected_date, items, amount, status, notes
     FROM public.purchase_orders
     WHERE id = $1`,
    [req.params.id]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Purchase order not found" });
  }

  const order = result.rows[0];

  const itemResult = await pool.query(
    `SELECT product_name, quantity, unit_price
     FROM public.purchase_order_items
     WHERE purchase_order_id = $1
     ORDER BY id`,
    [order.id]
  );

  res.json({ ...order, itemDetails: itemResult.rows });
});

// POST /api/vendor-purchase-orders
exports.create = asyncHandler(async (req, res) => {
  const {
    reference,
    vendor,
    branch = "",
    items,
    order_date,
    expected_date,
    amount,
    notes = ""
  } = req.body;

  if (
    !reference?.trim() ||
    !vendor?.trim() ||
    !order_date ||
    !expected_date ||
    amount === undefined ||
    amount === null ||
    amount === "" ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) < 0
  ) {
    return res.status(400).json({
      message: "Reference, Vendor, Order date, Expected date and Amount are required"
    });
  }

  if (new Date(order_date) > new Date(expected_date)) {
    return res.status(400).json({
      message: "Expected date must be on or after order date"
    });
  }

  const itemCount = Number(items ?? 0);

  if (!Number.isInteger(itemCount) || itemCount < 0) {
    return res.status(400).json({
      message: "Items must be a non-negative whole number"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO public.purchase_orders
        (reference, vendor, branch, items, order_date,
         expected_date, amount, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Pending', $8)
       RETURNING *`,
      [
        reference.trim(),
        vendor.trim(),
        branch.trim(),
        itemCount,
        order_date,
        expected_date,
        Number(amount),
        notes
      ]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Purchase order created successfully",
      purchaseOrder: result.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      return res.status(409).json({
        message: "Reference already exists"
      });
    }

    throw error;
  } finally {
    client.release();
  }
});

// PATCH /api/vendor-purchase-orders/:id/status
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!STATUSES.includes(status)) {
    return res.status(400).json({
      message: "Status must be Pending, Accepted, Rejected, Delivered or Closed"
    });
  }

  const result = await pool.query(
    `UPDATE public.purchase_orders
     SET status = $1
     WHERE id = $2
     RETURNING *`,
    [status, req.params.id]
  );

  if (!result.rowCount) {
    return res.status(404).json({ message: "Purchase order not found" });
  }

  res.json({
    message: "Purchase order status updated successfully",
    purchaseOrder: result.rows[0]
  });
});