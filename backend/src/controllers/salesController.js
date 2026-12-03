const pool = require("../config/db");

const BRANCHES = [
  "Head Office",
  "Mumbai Branch",
  "Bengaluru Branch",
  "Delhi Branch"
];

const SALES_PERSONS = [
  "Rahul Sharma",
  "Priya Nair",
  "Imran Qureshi",
  "Anita Desai",
  "Vikram Rao"
];

const INVOICE_STATUSES = [
  "Draft", "Pending", "Partially Paid", "Paid", "Overdue", "Cancelled"
];

const ESTIMATE_STATUSES = [
  "Draft", "Sent", "Accepted", "Rejected", "Expired", "Converted"
];

const TAX_TYPES = ["GST Estimate", "Non-GST Estimate"];

const PAYMENT_TERMS = ["Due on receipt"];

function csvEscape(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function sendCsv(res, filename, headers, rows) {
  const csv = [
    headers.map(csvEscape).join(","),
    ...rows.map(row => row.map(csvEscape).join(","))
  ].join("\r\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}"`
  );
  res.send("\uFEFF" + csv);
}

function calculateItems(items, isGst = true) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one line item is required.");
  }

  let subtotal = 0;
  let tax = 0;

  const calculated = items.map(item => {
    const quantity = Number(item.quantity ?? 1);
    const rate = Number(item.rate ?? 0);
    const discount = Number(item.discount ?? 0);
    const gstPercent = isGst ? Number(item.gst_percent ?? 18) : 0;

    if (
      !Number.isFinite(quantity) || quantity <= 0 ||
      !Number.isFinite(rate) || rate < 0 ||
      !Number.isFinite(discount) || discount < 0 ||
      !Number.isFinite(gstPercent) || gstPercent < 0
    ) {
      throw new Error("Invalid line item values.");
    }

    const gross = quantity * rate;
    const discountAmount = Math.min(discount, gross);
    const taxable = Math.max(0, gross - discountAmount);
    const taxAmount = taxable * gstPercent / 100;
    const lineTotal = taxable + taxAmount;

    subtotal += taxable;
    tax += taxAmount;

    return {
      product_id: item.product_id || null,
      product_name: item.product_name || null,
      description: item.description || null,
      hsn_sac: item.hsn_sac || null,
      quantity,
      unit: item.unit || "NOS",
      rate,
      discount: discountAmount,
      gst_percent: gstPercent,
      tax_amount: Number(taxAmount.toFixed(2)),
      line_total: Number(lineTotal.toFixed(2))
    };
  });

  return {
    items: calculated,
    subtotal: Number(subtotal.toFixed(2)),
    tax: Number(tax.toFixed(2))
  };
}

async function insertItems(client, table, foreignKey, parentId, items) {
  for (const item of items) {
    await client.query(
      `INSERT INTO ${table}
       (${foreignKey}, product_id, product_name, description, hsn_sac,
        quantity, unit, rate, discount, gst_percent, tax_amount, line_total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        parentId,
        item.product_id,
        item.product_name,
        item.description,
        item.hsn_sac,
        item.quantity,
        item.unit,
        item.rate,
        item.discount,
        item.gst_percent,
        item.tax_amount,
        item.line_total
      ]
    );
  }
}

exports.getOptions = async (req, res) => {
  try {
    const customers = await pool.query(
      `SELECT id, customer_name, business_name, contact_number, email,
              address, gstin, city, state, pin_code
       FROM customers
       ORDER BY customer_name`
    );

    const products = await pool.query(
      `SELECT id, product_name, product_code, description, hsn_code,
              tax_percent, selling_price, unit, status
       FROM products
       WHERE status IS NULL OR LOWER(status) = 'active'
       ORDER BY product_name`
    );

    res.json({
      customers: customers.rows,
      products: products.rows,
      branches: BRANCHES,
      salesPersons: SALES_PERSONS,
      invoiceStatuses: INVOICE_STATUSES,
      estimateStatuses: ESTIMATE_STATUSES,
      estimateTaxTypes: TAX_TYPES,
      paymentTerms: PAYMENT_TERMS
    });
  } catch (error) {
    console.error("Sales options error:", error);
    res.status(500).json({ message: "Unable to load sales options." });
  }
};

exports.listInvoices = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      payment = "",
      branch = "",
      salesPerson = "",
      fromDate = "",
      toDate = ""
    } = req.query;

    const values = [];
    const where = [];

    function add(condition, value) {
      values.push(value);
      where.push(condition.replace("?", `$${values.length}`));
    }

    if (search) {
      values.push(`%${search}%`);
      where.push(
        `(i.invoice_number ILIKE $${values.length}
          OR i.business_name ILIKE $${values.length})`
      );
    }

    if (status && status !== "All status") {
      add("i.invoice_status = ?", status);
    }

    if (payment && payment !== "All payments") {
      add("i.payment_status = ?", payment);
    }

    if (branch && branch !== "All branches") {
      add("i.branch = ?", branch);
    }

    if (salesPerson && salesPerson !== "All sales persons") {
      add("i.sales_person = ?", salesPerson);
    }

    if (fromDate) add("i.invoice_date >= ?::date", fromDate);
    if (toDate) add("i.invoice_date <= ?::date", toDate);

    const result = await pool.query(
      `SELECT i.id, i.invoice_number, i.invoice_date, i.due_date,
              i.customer_id, i.business_name, i.total, i.balance_due,
              i.invoice_status, i.payment_status, i.branch, i.sales_person,
              i.invoice_type, i.created_at
       FROM invoices i
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY i.invoice_date DESC NULLS LAST, i.id DESC`,
      values
    );

    const stats = await pool.query(
      `SELECT
         COALESCE(SUM(total) FILTER (
           WHERE invoice_date >= date_trunc('month', CURRENT_DATE)
         ), 0) AS sales_this_month,
         COUNT(*) FILTER (
           WHERE invoice_date >= date_trunc('month', CURRENT_DATE)
         ) AS invoices_mtd,
         COALESCE(AVG(total), 0) AS avg_order_value,
         COALESCE(SUM(balance_due), 0) AS outstanding
       FROM invoices`
    );

    res.json({
      invoices: result.rows,
      stats: stats.rows[0],
      count: result.rowCount
    });
  } catch (error) {
    console.error("List invoices error:", error);
    res.status(500).json({ message: "Unable to load invoices." });
  }
};

exports.createInvoice = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      invoice_number,
      invoice_date,
      due_date,
      customer_id,
      status = "Pending",
      tax_type = "GST Invoice",
      place_of_supply,
      payment_terms = "Due on receipt",
      sales_person,
      branch = "Head Office",
      shipping_address,
      notes,
      invoice_discount = 0,
      paid_amount = 0,
      items
    } = req.body;

    if (!invoice_number || !invoice_date || !customer_id) {
      return res.status(400).json({
        message: "Invoice #, Date and Customer are required."
      });
    }

    if (!INVOICE_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid invoice status." });
    }

    if (!BRANCHES.includes(branch)) {
      return res.status(400).json({ message: "Invalid branch." });
    }

    if (sales_person && !SALES_PERSONS.includes(sales_person)) {
      return res.status(400).json({ message: "Invalid sales person." });
    }

    const customerResult = await client.query(
      `SELECT id, customer_name, business_name
       FROM customers WHERE id = $1`,
      [customer_id]
    );

    if (!customerResult.rowCount) {
      return res.status(400).json({ message: "Customer not found." });
    }

    const customer = customerResult.rows[0];
    const isGst = tax_type !== "Non-GST Invoice";
    const totals = calculateItems(items, isGst);
    const discount = Number(invoice_discount);

    if (!Number.isFinite(discount) || discount < 0) {
      return res.status(400).json({ message: "Invalid invoice discount." });
    }

    const total = Math.max(
      0,
      totals.subtotal + totals.tax - discount
    );
    const paid = Number(paid_amount);

    if (!Number.isFinite(paid) || paid < 0 || paid > total) {
      return res.status(400).json({ message: "Invalid paid amount." });
    }

    const balance = Number((total - paid).toFixed(2));
    const paymentStatus =
      balance === 0 ? "Paid" :
      paid > 0 ? "Partially paid" : "Unpaid";

    await client.query("BEGIN");

    const inserted = await client.query(
      `INSERT INTO invoices
       (invoice_number, invoice_date, due_date, customer_id, business_name,
        invoice_type, amount, gst, total, payment_status, invoice_status,
        sales_person, branch, place_of_supply, payment_terms,
        shipping_address, notes, subtotal, invoice_discount, paid_amount,
        balance_due)
       VALUES
       ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       RETURNING *`,
      [
        invoice_number,
        invoice_date,
        due_date || null,
        customer.id,
        customer.business_name || customer.customer_name,
        tax_type,
        totals.subtotal,
        totals.tax,
        total,
        paymentStatus,
        status,
        sales_person || null,
        branch,
        place_of_supply || null,
        payment_terms,
        shipping_address || null,
        notes || null,
        totals.subtotal,
        discount,
        paid,
        balance
      ]
    );

    await insertItems(
      client,
      "invoice_items",
      "invoice_id",
      inserted.rows[0].id,
      totals.items
    );

    await client.query("COMMIT");
    res.status(201).json({
      message: "Invoice saved successfully.",
      invoice: inserted.rows[0],
      items: totals.items
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create invoice error:", error);

    if (error.code === "23505") {
      return res.status(409).json({ message: "Invoice number already exists." });
    }

    res.status(500).json({ message: error.message || "Unable to save invoice." });
  } finally {
    client.release();
  }
};

exports.getInvoice = async (req, res) => {
  try {
    const invoice = await pool.query(
      "SELECT * FROM invoices WHERE id = $1",
      [req.params.id]
    );

    if (!invoice.rowCount) {
      return res.status(404).json({ message: "Invoice not found." });
    }

    const items = await pool.query(
      "SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY id",
      [req.params.id]
    );

    res.json({ invoice: invoice.rows[0], items: items.rows });
  } catch (error) {
    console.error("Get invoice error:", error);
    res.status(500).json({ message: "Unable to load invoice." });
  }
};

exports.listEstimates = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      branch = "",
      salesPerson = "",
      fromDate = "",
      toDate = ""
    } = req.query;

    const values = [];
    const where = [];

    function add(condition, value) {
      values.push(value);
      where.push(condition.replace("?", `$${values.length}`));
    }

    if (search) {
      values.push(`%${search}%`);
      where.push(
        `(e.estimate_number ILIKE $${values.length}
          OR e.business_name ILIKE $${values.length})`
      );
    }

    if (status && status !== "All status") add("e.status = ?", status);
    if (branch && branch !== "All branches") add("e.branch = ?", branch);
    if (salesPerson && salesPerson !== "All sales persons") {
      add("e.sales_person = ?", salesPerson);
    }
    if (fromDate) add("e.estimate_date >= ?::date", fromDate);
    if (toDate) add("e.estimate_date <= ?::date", toDate);

    const result = await pool.query(
      `SELECT e.*
       FROM estimates e
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY e.estimate_date DESC, e.id DESC`,
      values
    );

    res.json({ estimates: result.rows, count: result.rowCount });
  } catch (error) {
    console.error("List estimates error:", error);
    res.status(500).json({ message: "Unable to load estimates." });
  }
};

exports.createEstimate = async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      estimate_number,
      estimate_date,
      valid_until,
      customer_id,
      status = "Draft",
      tax_type = "GST Estimate",
      place_of_supply,
      sales_person,
      branch = "Head Office",
      billing_address,
      shipping_address,
      notes,
      terms,
      estimate_discount = 0,
      items
    } = req.body;

    if (!estimate_number || !estimate_date || !customer_id) {
      return res.status(400).json({
        message: "Estimate #, Date and Customer are required."
      });
    }

    if (!ESTIMATE_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid estimate status." });
    }

    if (!TAX_TYPES.includes(tax_type)) {
      return res.status(400).json({ message: "Invalid tax type." });
    }

    if (!BRANCHES.includes(branch)) {
      return res.status(400).json({ message: "Invalid branch." });
    }

    if (sales_person && !SALES_PERSONS.includes(sales_person)) {
      return res.status(400).json({ message: "Invalid sales person." });
    }

    const customerResult = await client.query(
      `SELECT id, customer_name, business_name
       FROM customers WHERE id = $1`,
      [customer_id]
    );

    if (!customerResult.rowCount) {
      return res.status(400).json({ message: "Customer not found." });
    }

    const customer = customerResult.rows[0];
    const totals = calculateItems(items, tax_type === "GST Estimate");
    const discount = Number(estimate_discount);

    if (!Number.isFinite(discount) || discount < 0) {
      return res.status(400).json({ message: "Invalid estimate discount." });
    }

    const total = Math.max(
      0,
      totals.subtotal + totals.tax - discount
    );

    await client.query("BEGIN");

    const inserted = await client.query(
      `INSERT INTO estimates
       (estimate_number, estimate_date, valid_until, customer_id,
        business_name, status, tax_type, place_of_supply, sales_person,
        branch, billing_address, shipping_address, notes, terms,
        subtotal, tax, estimate_discount, total)
       VALUES
       ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       RETURNING *`,
      [
        estimate_number,
        estimate_date,
        valid_until || null,
        customer.id,
        customer.business_name || customer.customer_name,
        status,
        tax_type,
        place_of_supply || null,
        sales_person || null,
        branch,
        billing_address || null,
        shipping_address || null,
        notes || null,
        terms || null,
        totals.subtotal,
        totals.tax,
        discount,
        total
      ]
    );

    await insertItems(
      client,
      "estimate_items",
      "estimate_id",
      inserted.rows[0].id,
      totals.items
    );

    await client.query("COMMIT");
    res.status(201).json({
      message: "Estimate saved successfully.",
      estimate: inserted.rows[0],
      items: totals.items
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create estimate error:", error);

    if (error.code === "23505") {
      return res.status(409).json({ message: "Estimate number already exists." });
    }

    res.status(500).json({ message: error.message || "Unable to save estimate." });
  } finally {
    client.release();
  }
};

exports.getEstimate = async (req, res) => {
  try {
    const estimate = await pool.query(
      "SELECT * FROM estimates WHERE id = $1",
      [req.params.id]
    );

    if (!estimate.rowCount) {
      return res.status(404).json({ message: "Estimate not found." });
    }

    const items = await pool.query(
      "SELECT * FROM estimate_items WHERE estimate_id = $1 ORDER BY id",
      [req.params.id]
    );

    res.json({ estimate: estimate.rows[0], items: items.rows });
  } catch (error) {
    console.error("Get estimate error:", error);
    res.status(500).json({ message: "Unable to load estimate." });
  }
};

exports.exportInvoices = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT invoice_number, business_name, total, balance_due,
              invoice_status, payment_status, invoice_date
       FROM invoices ORDER BY invoice_date DESC NULLS LAST, id DESC`
    );

    sendCsv(
      res,
      "invoices.csv",
      ["Invoice", "Customer", "Total", "Balance", "Status", "Payment", "Date"],
      result.rows.map(row => [
        row.invoice_number, row.business_name, row.total, row.balance_due,
        row.invoice_status, row.payment_status, row.invoice_date
      ])
    );
  } catch (error) {
    console.error("Export invoices error:", error);
    res.status(500).json({ message: "Unable to export invoices." });
  }
};

exports.exportEstimates = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT estimate_number, business_name, estimate_date, valid_until,
              total, status, sales_person
       FROM estimates ORDER BY estimate_date DESC, id DESC`
    );

    sendCsv(
      res,
      "estimates.csv",
      ["Estimate", "Customer", "Date", "Valid Until", "Total", "Status", "Sales Person"],
      result.rows.map(row => [
        row.estimate_number, row.business_name, row.estimate_date,
        row.valid_until, row.total, row.status, row.sales_person
      ])
    );
  } catch (error) {
    console.error("Export estimates error:", error);
    res.status(500).json({ message: "Unable to export estimates." });
  }
};

