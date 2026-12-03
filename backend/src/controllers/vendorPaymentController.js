
const pool = require("../config/db");

const STATUSES = ["Pending", "Paid", "Overdue", "Partial"];

const statusSql = `
  CASE
    WHEN paid >= amount THEN 'Paid'
    WHEN due_date IS NOT NULL AND due_date < CURRENT_DATE THEN 'Overdue'
    WHEN paid > 0 THEN 'Partial'
    ELSE 'Pending'
  END
`;

// GET /api/vendor-payments/summary
exports.getSummary = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(SUM(amount), 0) AS invoiced,
        COALESCE(SUM(paid), 0) AS paid,
        COALESCE(SUM(amount - paid), 0) AS outstanding,
        COUNT(*) FILTER (
          WHERE due_date < CURRENT_DATE AND paid < amount
        )::int AS overdue
      FROM public.vendor_payments
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Vendor payment summary error:", error);
    res.status(500).json({ message: "Failed to load payment summary" });
  }
};

// GET /api/vendor-payments?status=Pending&search=Nova
exports.getPayments = async (req, res) => {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const values = [];

    if (status && status !== "All statuses") {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      values.push(status);
      conditions.push(`(${statusSql}) = $${values.length}`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(`(
        reference ILIKE $${values.length}
        OR vendor ILIKE $${values.length}
        OR COALESCE(po_reference, '') ILIKE $${values.length}
      )`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const result = await pool.query(`
      SELECT
        id,
        reference,
        vendor,
        po_reference,
        invoice_date,
        due_date,
        amount,
        paid,
        amount - paid AS outstanding,
        ${statusSql} AS status
      FROM public.vendor_payments
      ${where}
      ORDER BY id DESC
    `, values);

    const pendingStatuses = ["Pending", "Partial", "Overdue"];

    res.json({
      pendingPayments: result.rows.filter(
        row => pendingStatuses.includes(row.status)
      ),
      paidPayments: result.rows.filter(
        row => row.status === "Paid"
      )
    });
  } catch (error) {
    console.error("Get vendor payments error:", error);
    res.status(500).json({
      message: "Failed to fetch vendor payments",
      error: error.message
    });
  }
};

// POST /api/vendor-payments
// Reference auto-generated; don't send reference in request body.
exports.createInvoice = async (req, res) => {
  const {
    vendor,
    po_reference,
    invoice_date,
    due_date,
    amount
  } = req.body;

  if (
    typeof vendor !== "string" ||
    !vendor.trim() ||
    !invoice_date ||
    amount === undefined ||
    amount === null ||
    amount === "" ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0
  ) {
    return res.status(400).json({
      message: "Vendor, invoice date and a valid amount are required"
    });
  }

  const validDate = value => {
    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [y, m, d] = value.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));

    return date.getUTCFullYear() === y &&
      date.getUTCMonth() === m - 1 &&
      date.getUTCDate() === d;
  };

  if (!validDate(invoice_date) || (due_date && !validDate(due_date))) {
    return res.status(400).json({
      message: "Dates must use YYYY-MM-DD format"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    if (po_reference && po_reference.trim()) {
      const poResult = await client.query(
        `SELECT vendor FROM public.purchase_orders
         WHERE reference = $1 LIMIT 1`,
        [po_reference.trim()]
      );

      if (poResult.rowCount === 0) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "PO reference not found"
        });
      }

      if (
        poResult.rows[0].vendor.trim().toLowerCase() !==
        vendor.trim().toLowerCase()
      ) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "Vendor does not match the PO reference"
        });
      }
    }

    const inserted = await client.query(
      `INSERT INTO public.vendor_payments
        (reference, vendor, po_reference, invoice_date, due_date, amount)
       VALUES ('TEMP-' || gen_random_uuid()::text, $1, $2, $3, $4, $5)
       RETURNING id`,
      [
        vendor.trim(),
        po_reference?.trim() || null,
        invoice_date,
        due_date || null,
        Number(amount)
      ]
    );

    const id = inserted.rows[0].id;
    const reference = `PMT-${String(1000 + id).padStart(4, "0")}`;

    const result = await client.query(
      `UPDATE public.vendor_payments
       SET reference = $1
       WHERE id = $2
       RETURNING *`,
      [reference, id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Vendor invoice created successfully",
      invoice: {
        ...result.rows[0],
        outstanding: Number(result.rows[0].amount),
        status: "Pending"
      }
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create vendor invoice error:", error);
    res.status(500).json({
      message: "Failed to create vendor invoice",
      error: error.message
    });
  } finally {
    client.release();
  }
};

// GET /api/vendor-payments/:id
exports.getPaymentById = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id, reference, vendor, po_reference,
        invoice_date, due_date, amount, paid,
        amount - paid AS outstanding,
        ${statusSql} AS status
      FROM public.vendor_payments
      WHERE id = $1
    `, [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Get invoice error:", error);
    res.status(500).json({
      message: "Failed to fetch invoice",
      error: error.message
    });
  }
};

// POST /api/vendor-payments/:id/pay
// Body: { "amount": 1000 }
exports.payInvoice = async (req, res) => {
  const paymentAmount = Number(req.body.amount);

  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return res.status(400).json({
      message: "Enter a valid payment amount"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const current = await client.query(
      `SELECT * FROM public.vendor_payments
       WHERE id = $1 FOR UPDATE`,
      [req.params.id]
    );

    if (current.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Invoice not found" });
    }

    const invoice = current.rows[0];
    const outstanding = Number(invoice.amount) - Number(invoice.paid);

    if (outstanding <= 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Invoice is already fully paid"
      });
    }

    if (paymentAmount > outstanding) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Payment amount cannot exceed outstanding amount",
        outstanding
      });
    }

    const result = await client.query(
      `UPDATE public.vendor_payments
       SET paid = paid + $1
       WHERE id = $2
       RETURNING *`,
      [paymentAmount, req.params.id]
    );

    await client.query("COMMIT");

    const updated = result.rows[0];
    const paid = Number(updated.paid);
    const amount = Number(updated.amount);
    let status = "Pending";

    if (paid >= amount) status = "Paid";
    else if (
      updated.due_date &&
      new Date(updated.due_date).toISOString().slice(0, 10) <
      new Date().toISOString().slice(0, 10)
    ) status = "Overdue";
    else if (paid > 0) status = "Partial";

    res.json({
      message: "Payment recorded successfully",
      invoice: {
        ...updated,
        outstanding: amount - paid,
        status
      }
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Pay invoice error:", error);
    res.status(500).json({
      message: "Failed to record payment",
      error: error.message
    });
  } finally {
    client.release();
  }
};

// GET /api/vendor-payments/export
exports.exportPayments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        reference, vendor, po_reference, due_date,
        amount, paid, amount - paid AS outstanding,
        ${statusSql} AS status
      FROM public.vendor_payments
      ORDER BY id DESC
    `);

    const headers = [
      "Reference", "Vendor", "PO", "Due",
      "Amount", "Paid", "Outstanding", "Status"
    ];

    const csvValue = value =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const lines = result.rows.map(row => [
      row.reference,
      row.vendor,
      row.po_reference,
      row.due_date,
      row.amount,
      row.paid,
      row.outstanding,
      row.status
    ].map(csvValue).join(","));

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="vendor-payments.csv"'
    );

    res.send(
      "\uFEFF" +
      [headers.map(csvValue).join(","), ...lines].join("\r\n")
    );
  } catch (error) {
    console.error("Export vendor payments error:", error);
    res.status(500).json({
      message: "Failed to export vendor payments",
      error: error.message
    });
  }
};
