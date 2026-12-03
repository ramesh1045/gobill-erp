
const pool = require("../config/db");
const ExcelJS = require("exceljs");

const STATUSES = ["Draft", "Posted", "Paid", "Partial", "Cancelled"];
const PAYMENT_METHODS = ["Cash", "UPI", "Bank", "Card"];

// GET /api/purchases/dropdowns
const getDropdowns = async (req, res) => {
  try {
    const [suppliers, warehouses, products] = await Promise.all([
      pool.query("SELECT name FROM public.suppliers ORDER BY name"),
      pool.query("SELECT name FROM public.warehouses ORDER BY name"),
      pool.query(`
        SELECT id, name, sku, description, cost_price, gst_percent, unit
        FROM public.products
        ORDER BY name
      `)
    ]);

    return res.json({
      suppliers: suppliers.rows.map(row => row.name),
      warehouses: warehouses.rows.map(row => row.name),
      products: products.rows,
      statuses: STATUSES,
      paymentMethods: PAYMENT_METHODS
    });
  } catch (error) {
    console.error("Purchase dropdown error:", error);
    return res.status(500).json({
      message: "Failed to load purchase dropdowns",
      error: error.message
    });
  }
};

const buildFilters = query => {
  const conditions = [];
  const values = [];

  const search = String(query.search || "").trim();
  const status = String(query.status || "").trim();
  const supplierName = String(
    query.supplierName || query.supplier_name || ""
  ).trim();

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(
      p.purchase_number ILIKE $${values.length}
      OR p.supplier_name ILIKE $${values.length}
    )`);
  }

  if (status && !["all", "All status"].includes(status)) {
    if (STATUSES.includes(status)) {
      values.push(status);
      conditions.push(`p.status = $${values.length}`);
    } else {
      conditions.push("1 = 0");
    }
  }

  if (
    supplierName &&
    !["all", "All suppliers"].includes(supplierName)
  ) {
    values.push(supplierName);
    conditions.push(`p.supplier_name = $${values.length}`);
  }

  return {
    where: conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "",
    values
  };
};

// GET /api/purchases
const getPurchases = async (req, res) => {
  try {
    const { where, values } = buildFilters(req.query);

    const result = await pool.query(`
      SELECT
        p.id,
        p.purchase_number,
        p.purchase_date,
        p.due_date,
        p.supplier_name,
        p.warehouse_name,
        p.payment_method,
        p.subtotal,
        p.gst_amount,
        p.bill_discount,
        p.transport_charges,
        p.other_charges,
        p.grand_total,
        p.paid_amount,
        p.balance,
        p.status,
        p.notes,
        p.created_at
      FROM public.purchases p
      ${where}
      ORDER BY p.id DESC
    `, values);

    const summary = await pool.query(`
      SELECT
        COALESCE(SUM(grand_total), 0) AS total_purchases,
        COALESCE(SUM(paid_amount), 0) AS total_paid,
        COALESCE(SUM(balance), 0) AS total_payables,
        COUNT(*) FILTER (
          WHERE status IN ('Draft', 'Posted', 'Partial')
        ) AS pending_bills,
        COALESCE(
          SUM(grand_total) FILTER (
            WHERE purchase_date = CURRENT_DATE
          ), 0
        ) AS today_purchases
      FROM public.purchases
    `);

    return res.json({
      count: result.rows.length,
      purchases: result.rows,
      summary: summary.rows[0]
    });
  } catch (error) {
    console.error("Get purchases error:", error);
    return res.status(500).json({
      message: "Failed to fetch purchases",
      error: error.message
    });
  }
};

// POST /api/purchases
const createPurchase = async (req, res) => {
  const {
    purchase_number,
    purchase_date,
    due_date = null,
    status = "Posted",
    supplier_name,
    warehouse_name = null,
    payment_method = "Cash",
    items,
    notes = "",
    bill_discount = 0,
    transport_charges = 0,
    other_charges = 0,
    paid_amount = 0
  } = req.body;

  if (
    typeof purchase_number !== "string" ||
    !purchase_number.trim() ||
    !purchase_date ||
    typeof supplier_name !== "string" ||
    !supplier_name.trim() ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({
      message:
        "Purchase number, purchase date, supplier name and at least one item are required"
    });
  }

  if (
    warehouse_name !== null &&
    warehouse_name !== undefined &&
    (typeof warehouse_name !== "string" || !warehouse_name.trim())
  ) {
    return res.status(400).json({
      message: "Warehouse name must be a valid name or null"
    });
  }

  if (!STATUSES.includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  if (!PAYMENT_METHODS.includes(payment_method)) {
    return res.status(400).json({ message: "Invalid payment method" });
  }

  const amountFields = {
    bill_discount,
    transport_charges,
    other_charges,
    paid_amount
  };

  for (const [field, value] of Object.entries(amountFields)) {
    if (
      value === "" ||
      !Number.isFinite(Number(value)) ||
      Number(value) < 0
    ) {
      return res.status(400).json({
        message: `Enter a valid ${field}`
      });
    }
  }

  for (const item of items) {
    if (
      !Number.isInteger(Number(item.product_id)) ||
      Number(item.product_id) <= 0 ||
      !Number.isFinite(Number(item.qty)) ||
      Number(item.qty) <= 0 ||
      !Number.isFinite(Number(item.purchase_price)) ||
      Number(item.purchase_price) < 0 ||
      !Number.isFinite(Number(item.gst_percent)) ||
      Number(item.gst_percent) < 0 ||
      Number(item.gst_percent) > 100 ||
      !Number.isFinite(Number(item.discount ?? 0)) ||
      Number(item.discount ?? 0) < 0
    ) {
      return res.status(400).json({
        message: "Invalid product, quantity, price, GST or discount"
      });
    }
  }

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    // Confirm the exact database/schema used by this API.
    const dbCheck = await client.query(`
      SELECT
        current_database() AS database_name,
        EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'purchases'
            AND column_name = 'warehouse_name'
        ) AS has_warehouse_name
    `);

    if (!dbCheck.rows[0].has_warehouse_name) {
      throw new Error(
        `warehouse_name column missing in public.purchases; database=${dbCheck.rows[0].database_name}`
      );
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const supplierResult = await client.query(
      "SELECT name FROM public.suppliers WHERE name = $1 LIMIT 1",
      [supplier_name.trim()]
    );

    if (!supplierResult.rowCount) {
      throw new Error("Supplier not found");
    }

    const savedSupplierName = supplierResult.rows[0].name;
    let savedWarehouseName = null;

    if (warehouse_name && warehouse_name.trim()) {
      const warehouseResult = await client.query(
        "SELECT name FROM public.warehouses WHERE name = $1 LIMIT 1",
        [warehouse_name.trim()]
      );

      if (!warehouseResult.rowCount) {
        throw new Error("Warehouse not found");
      }

      savedWarehouseName = warehouseResult.rows[0].name;
    }

    let subtotal = 0;
    let gstAmount = 0;
    const preparedItems = [];

    for (const item of items) {
      const productResult = await client.query(
        `SELECT id, name, sku, description
         FROM public.products
         WHERE id = $1`,
        [Number(item.product_id)]
      );

      if (!productResult.rowCount) {
        throw new Error(`Product not found: ${item.product_id}`);
      }

      const product = productResult.rows[0];
      const qty = Number(item.qty);
      const price = Number(item.purchase_price);
      const gst = Number(item.gst_percent);
      const discount = Number(item.discount ?? 0);

      const gross = qty * price;

      if (discount > gross) {
        throw new Error(
          `Discount cannot exceed product amount for ${product.name}`
        );
      }

      const taxable = gross - discount;
      const tax = taxable * gst / 100;
      const total = taxable + tax;

      subtotal += taxable;
      gstAmount += tax;

      preparedItems.push({
        product_id: product.id,
        sku: product.sku,
        description: item.description ?? product.description ?? "",
        qty,
        purchase_price: price,
        gst_percent: gst,
        discount,
        total
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    gstAmount = Number(gstAmount.toFixed(2));

    const grandTotal = Number((
      subtotal +
      gstAmount -
      Number(bill_discount) +
      Number(transport_charges) +
      Number(other_charges)
    ).toFixed(2));

    const paidAmount = Number(Number(paid_amount).toFixed(2));

    if (grandTotal < 0 || paidAmount > grandTotal) {
      throw new Error(
        "Grand total must be non-negative and paid amount cannot exceed grand total"
      );
    }

    const balance = Number((grandTotal - paidAmount).toFixed(2));

    const purchaseResult = await client.query(
      `INSERT INTO public.purchases (
        purchase_number,
        purchase_date,
        due_date,
        status,
        supplier_name,
        warehouse_name,
        payment_method,
        notes,
        subtotal,
        gst_amount,
        bill_discount,
        transport_charges,
        other_charges,
        grand_total,
        paid_amount,
        balance
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14, $15, $16
      )
      RETURNING *`,
      [
        purchase_number.trim(),
        purchase_date,
        due_date || null,
        status,
        savedSupplierName,
        savedWarehouseName,
        payment_method,
        notes,
        subtotal,
        gstAmount,
        Number(bill_discount),
        Number(transport_charges),
        Number(other_charges),
        grandTotal,
        paidAmount,
        balance
      ]
    );

    const purchase = purchaseResult.rows[0];

    for (const item of preparedItems) {
      await client.query(
        `INSERT INTO public.purchase_items (
          purchase_id,
          product_id,
          description,
          qty,
          purchase_price,
          gst_percent,
          discount,
          total
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          purchase.id,
          item.product_id,
          item.description,
          item.qty,
          item.purchase_price,
          item.gst_percent,
          item.discount,
          Number(item.total.toFixed(2))
        ]
      );

      // inventory_stock schema has item_name, sku, quantity, rate.
      // It has no warehouse_name, product or status columns.
      if (["Posted", "Paid", "Partial"].includes(status) && item.sku) {
        const stockResult = await client.query(
          `SELECT id
           FROM public.inventory_stock
           WHERE sku = $1
           FOR UPDATE`,
          [item.sku]
        );

        if (stockResult.rowCount) {
          await client.query(
            `UPDATE public.inventory_stock
             SET quantity = quantity + $1,
                 item_name = $2,
                 rate = $3
             WHERE id = $4`,
            [
              item.qty,
              item.description || item.sku,
              item.purchase_price,
              stockResult.rows[0].id
            ]
          );
        } else {
          await client.query(
            `INSERT INTO public.inventory_stock (
              item_name, sku, quantity, rate
            )
            VALUES ($1, $2, $3, $4)`,
            [
              item.description || item.sku,
              item.sku,
              item.qty,
              item.purchase_price
            ]
          );
        }
      }
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      message: "Purchase saved successfully",
      purchase
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Purchase rollback error:", rollbackError.message);
      }
    }

    console.error("Create purchase error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "Purchase number already exists"
      });
    }

    if (
      error.message === "Supplier not found" ||
      error.message === "Warehouse not found" ||
      error.message.startsWith("Product not found:") ||
      error.message.startsWith("Discount cannot exceed") ||
      error.message.startsWith("Grand total must")
    ) {
      return res.status(400).json({ message: error.message });
    }

    return res.status(500).json({
      message: "Failed to save purchase",
      error: error.message
    });
  } finally {
    if (client) client.release();
  }
};

// GET /api/purchases/:id
const getPurchaseById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid purchase ID" });
    }

    const purchaseResult = await pool.query(
      "SELECT * FROM public.purchases WHERE id = $1",
      [id]
    );

    if (!purchaseResult.rowCount) {
      return res.status(404).json({ message: "Purchase not found" });
    }

    const itemsResult = await pool.query(
      `SELECT pi.*, pr.name AS product_name, pr.sku
       FROM public.purchase_items pi
       JOIN public.products pr ON pr.id = pi.product_id
       WHERE pi.purchase_id = $1
       ORDER BY pi.id`,
      [id]
    );

    return res.json({
      ...purchaseResult.rows[0],
      items: itemsResult.rows
    });
  } catch (error) {
    console.error("Get purchase error:", error);
    return res.status(500).json({
      message: "Failed to fetch purchase",
      error: error.message
    });
  }
};

// GET /api/purchases/export
const exportPurchases = async (req, res) => {
  try {
    const { where, values } = buildFilters(req.query);

    const result = await pool.query(
      `SELECT
        p.purchase_number,
        p.supplier_name AS supplier,
        p.purchase_date,
        p.grand_total,
        p.gst_amount,
        p.paid_amount,
        p.balance,
        p.status,
        p.created_at
       FROM public.purchases p
       ${where}
       ORDER BY p.id DESC`,
      values
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Purchases");

    sheet.columns = [
      { header: "Purchase No", key: "purchase_number", width: 22 },
      { header: "Supplier", key: "supplier", width: 28 },
      { header: "Bill Date", key: "purchase_date", width: 16 },
      { header: "Total", key: "grand_total", width: 16 },
      { header: "GST", key: "gst_amount", width: 16 },
      { header: "Paid", key: "paid_amount", width: 16 },
      { header: "Balance", key: "balance", width: 16 },
      { header: "Status", key: "status", width: 16 },
      { header: "Created", key: "created_at", width: 22 }
    ];

    result.rows.forEach(row => sheet.addRow(row));
    sheet.getRow(1).font = { bold: true };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="purchases.xlsx"'
    );

    await workbook.xlsx.write(res);
    return res.end();
  } catch (error) {
    console.error("Export purchases error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        message: "Failed to export purchases",
        error: error.message
      });
    }
  }
};

module.exports = {
  getDropdowns,
  getPurchases,
  createPurchase,
  getPurchaseById,
  exportPurchases
};
