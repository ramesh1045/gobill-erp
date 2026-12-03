
const pool = require('../config/db');

const generateEstimateNumber = async (client) => {
  const year = new Date().getFullYear();

  const result = await client.query(
    `SELECT estimate_number
     FROM estimates
     WHERE estimate_number LIKE $1
     ORDER BY id DESC
     LIMIT 1`,
    [`EST-${year}-%`]
  );

  let nextNumber = 1;

  if (result.rows.length > 0) {
    const lastNumber = Number(
      result.rows[0].estimate_number.split('-').pop()
    );
    nextNumber = lastNumber + 1;
  }

  return `EST-${year}-${String(nextNumber).padStart(4, '0')}`;
};

const calculateItems = (items, taxType) => {
  let subtotal = 0;
  let tax = 0;

  const processedItems = items.map((item) => {
    const quantity = Number(item.quantity);
    const rate = Number(item.rate);
    const discountPercent = Number(item.discount_percent ?? 0);
    const gstPercent = Number(item.gst_percent ?? 0);

    if (
      !Number.isFinite(quantity) || quantity <= 0 ||
      !Number.isFinite(rate) || rate < 0 ||
      !Number.isFinite(discountPercent) ||
      discountPercent < 0 || discountPercent > 100 ||
      !Number.isFinite(gstPercent) || gstPercent < 0
    ) {
      throw new Error('Invalid item quantity, rate, discount or GST.');
    }

    const gross = quantity * rate;
    const discount = gross * discountPercent / 100;
    const taxable = gross - discount;

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (taxType === 'GST Estimate') {
      if (item.tax_type === 'IGST') {
        igst = taxable * gstPercent / 100;
      } else {
        cgst = taxable * (gstPercent / 2) / 100;
        sgst = taxable * (gstPercent / 2) / 100;
      }
    }

    const itemTax = cgst + sgst + igst;
    const lineTotal = taxable + itemTax;

    subtotal += gross;
    tax += itemTax;

    return {
      product_id: item.product_id || null,
      product_name: item.product_name || item.description || 'Item',
      description: item.description || null,
      hsn_sac: item.hsn_sac || null,
      quantity,
      unit: item.unit || 'NOS',
      rate,
      discount,
      gst_percent: taxType === 'GST Estimate' ? gstPercent : 0,
      tax_amount: itemTax,
      line_total: lineTotal
    };
  });

  return {
    subtotal: Number(subtotal.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    items: processedItems.map((item) => ({
      ...item,
      discount: Number(item.discount.toFixed(2)),
      tax_amount: Number(item.tax_amount.toFixed(2)),
      line_total: Number(item.line_total.toFixed(2))
    }))
  };
};

const insertEstimateItems = async (client, estimateId, items) => {
  for (const item of items) {
    await client.query(
      `INSERT INTO estimate_items
       (
         estimate_id, product_id, product_name, description,
         hsn_sac, quantity, unit, rate, discount,
         gst_percent, tax_amount, line_total
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        estimateId,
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
};

// CREATE ESTIMATE
exports.createEstimate = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    const {
      estimate_number,
      estimate_date,
      valid_until,
      expiry_date,
      customer_id,
      status = 'Draft',
      tax_type = 'GST Estimate',
      place_of_supply,
      sales_person,
      branch = 'Head Office',
      billing_address,
      shipping_address,
      notes,
      terms,
      estimate_discount = 0,
      items
    } = req.body;

    const validUntil = valid_until || expiry_date;

    if (!estimate_number || !estimate_date || !customer_id) {
      return res.status(400).json({
        message: 'Estimate number, date and customer are required.'
      });
    }

    if (!validUntil) {
      return res.status(400).json({
        message: 'Expiry date is required.'
      });
    }

    if (!['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired', 'Converted'].includes(status)) {
      return res.status(400).json({ message: 'Invalid estimate status.' });
    }

    if (!['GST Estimate', 'Non-GST Estimate'].includes(tax_type)) {
      return res.status(400).json({ message: 'Invalid tax type.' });
    }

    if (!['Head Office', 'Mumbai Branch', 'Bengaluru Branch', 'Delhi Branch'].includes(branch)) {
      return res.status(400).json({ message: 'Invalid branch.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'At least one item is required.' });
    }

    const discount = Number(estimate_discount);

    if (!Number.isFinite(discount) || discount < 0) {
      return res.status(400).json({ message: 'Invalid estimate discount.' });
    }

    const customerResult = await pool.query(
      `SELECT id, customer_name, business_name
       FROM customers
       WHERE id = $1`,
      [customer_id]
    );

    if (customerResult.rowCount === 0) {
      return res.status(400).json({ message: 'Customer not found.' });
    }

    const totals = calculateItems(items, tax_type);
    const total = Number(
      Math.max(0, totals.subtotal + totals.tax - discount).toFixed(2)
    );

    await client.query('BEGIN');
    transactionStarted = true;

    const inserted = await client.query(
      `INSERT INTO estimates
       (
         estimate_number, estimate_date, valid_until, expiry_date,
         customer_id, business_name, status, tax_type, place_of_supply,
         sales_person, branch, billing_address, shipping_address,
         notes, terms, subtotal, tax, estimate_discount, total
       )
       VALUES
       ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
       RETURNING *`,
      [
        estimate_number,
        estimate_date,
        validUntil,
        validUntil,
        customer_id,
        customerResult.rows[0].business_name || customerResult.rows[0].customer_name,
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

    const estimate = inserted.rows[0];

    await insertEstimateItems(client, estimate.id, totals.items);

    await client.query('COMMIT');
    transactionStarted = false;

    return res.status(201).json({
      message: 'Estimate created successfully.',
      estimate,
      items: totals.items
    });
  } catch (err) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackErr) {
        console.error('Estimate rollback error:', rollbackErr);
      }
    }

    console.error('Create estimate error:', err);

    if (err.code === '23505') {
      return res.status(409).json({ message: 'Estimate number already exists.' });
    }

    return res.status(500).json({
      message: 'Unable to create estimate.',
      error: err.message
    });
  } finally {
    if (client) client.release();
  }
};

// GET ALL ESTIMATES
exports.getAllEstimates = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM estimates ORDER BY id DESC'
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('Get estimates error:', err);
    return res.status(500).json({ message: 'Unable to fetch estimates.' });
  }
};

// GET ESTIMATE BY ID
exports.getEstimateById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM estimates WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Estimate not found.' });
    }

    const items = await pool.query(
      'SELECT * FROM estimate_items WHERE estimate_id = $1 ORDER BY id',
      [id]
    );

    return res.json({
      estimate: result.rows[0],
      items: items.rows
    });
  } catch (err) {
    console.error('Get estimate error:', err);
    return res.status(500).json({ message: 'Unable to fetch estimate.' });
  }
};

// APPROVE ESTIMATE
exports.approveEstimate = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE estimates
       SET status = 'Accepted', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Estimate not found.' });
    }

    return res.json({
      message: 'Estimate accepted successfully.',
      estimate: result.rows[0]
    });
  } catch (err) {
    console.error('Accept estimate error:', err);
    return res.status(500).json({ message: 'Unable to accept estimate.', error: err.message });
  }
};

// REJECT ESTIMATE
exports.rejectEstimate = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE estimates
       SET status = 'Rejected', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Estimate not found.' });
    }

    return res.json({
      message: 'Estimate rejected successfully.',
      estimate: result.rows[0]
    });
  } catch (err) {
    console.error('Reject estimate error:', err);
    return res.status(500).json({ message: 'Unable to reject estimate.', error: err.message });
  }
};

// GET EXPIRED ESTIMATES
exports.getExpiredEstimates = async (req, res) => {
  try {
    await pool.query(
      `UPDATE estimates
       SET status = 'Expired'
       WHERE COALESCE(valid_until, expiry_date) < CURRENT_DATE
       AND status NOT IN ('Converted', 'Rejected')`
    );

    const result = await pool.query(
      `SELECT * FROM estimates
       WHERE status = 'Expired'
       ORDER BY COALESCE(valid_until, expiry_date) ASC`
    );

    return res.json(result.rows);
  } catch (err) {
    console.error('Expired estimates error:', err);
    return res.status(500).json({ message: 'Unable to fetch expired estimates.' });
  }
};

// CONVERT ESTIMATE TO INVOICE
// Invoice table schema may differ. This endpoint intentionally returns a clear
// response until the actual invoices/invoice_items columns are verified.
exports.convertToInvoice = async (req, res) => {
  return res.status(501).json({
    message: 'Estimate creation is supported. Invoice conversion needs the current invoices and invoice_items table schema before it can be implemented safely.'
  });
};
