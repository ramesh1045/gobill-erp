const pool = require('../config/db');

const {
  createOrder,
  verifyPaymentSignature
} = require('../services/paymentService');


// =====================================================
// 1. RECEIVE MANUAL PAYMENT
// =====================================================

const receivePayment = async (req, res) => {
  try {
    const {
      invoice_id,
      customer_name,
      customer_email,
      customer_mobile,
      invoice_amount,
      paid_amount,
      payment_date,
      payment_method,
      transaction_reference,
      notes,
      received_by
    } = req.body;

    if (!invoice_id) {
      return res.status(400).json({
        message: 'Invoice ID is required'
      });
    }

    if (!paid_amount || Number(paid_amount) <= 0) {
      return res.status(400).json({
        message: 'Paid amount must be greater than 0'
      });
    }

    const invoiceAmount = Number(invoice_amount);
    const paidAmount = Number(paid_amount);

    if (Number.isNaN(invoiceAmount) || invoiceAmount <= 0) {
      return res.status(400).json({
        message: 'Valid invoice amount is required'
      });
    }

    if (paidAmount > invoiceAmount) {
      return res.status(400).json({
        message: 'Paid amount cannot be greater than invoice amount'
      });
    }

    const dueAmount = invoiceAmount - paidAmount;

    let status = 'Partial';

    if (dueAmount === 0) {
      status = 'Paid';
    }

    const result = await pool.query(
      `
      INSERT INTO payments
      (
        invoice_id,
        customer_name,
        customer_email,
        customer_mobile,
        invoice_amount,
        paid_amount,
        due_amount,
        payment_date,
        payment_method,
        transaction_reference,
        status,
        notes,
        received_by
      )
      VALUES
      (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13
      )
      RETURNING *
      `,
      [
        invoice_id,
        customer_name || null,
        customer_email || null,
        customer_mobile || null,
        invoiceAmount,
        paidAmount,
        dueAmount,
        payment_date || new Date(),
        payment_method || null,
        transaction_reference || null,
        status,
        notes || null,
        received_by || null
      ]
    );

    return res.status(201).json({
      message: 'Payment received successfully',
      payment: result.rows[0]
    });

  } catch (err) {
    console.error('Receive Payment Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 2. GET ALL PAYMENTS
// =====================================================

const getAllPayments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM payments
      ORDER BY id DESC
    `);

    return res.json(result.rows);

  } catch (err) {
    console.error('Get All Payments Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 3. GET PAYMENT BY ID
// =====================================================

const getPaymentById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT *
      FROM payments
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Payment not found'
      });
    }

    return res.json(result.rows[0]);

  } catch (err) {
    console.error('Get Payment By ID Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 4. GET DUE PAYMENTS
// =====================================================

const getDuePayments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM payments
      WHERE due_amount > 0
      ORDER BY payment_date ASC
    `);

    return res.json(result.rows);

  } catch (err) {
    console.error('Get Due Payments Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 5. GET PARTIAL PAYMENTS
// =====================================================

const getPartialPayments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM payments
      WHERE status = 'Partial'
      ORDER BY payment_date DESC
    `);

    return res.json(result.rows);

  } catch (err) {
    console.error('Get Partial Payments Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 6. GET PAID PAYMENTS
// =====================================================

const getPaidPayments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM payments
      WHERE status = 'Paid'
      ORDER BY payment_date DESC
    `);

    return res.json(result.rows);

  } catch (err) {
    console.error('Get Paid Payments Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 7. PAYMENT SUMMARY
// =====================================================

const paymentSummary = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) AS total_transactions,
        COALESCE(SUM(invoice_amount), 0) AS total_invoice_amount,
        COALESCE(SUM(paid_amount), 0) AS total_paid_amount,
        COALESCE(SUM(due_amount), 0) AS total_due_amount
      FROM payments
    `);

    const data = result.rows[0];

    return res.json({
      totalTransactions: Number(data.total_transactions),
      totalInvoiceAmount: Number(data.total_invoice_amount),
      totalPaidAmount: Number(data.total_paid_amount),
      totalDueAmount: Number(data.total_due_amount)
    });

  } catch (err) {
    console.error('Payment Summary Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 8. CREATE PAYMENT REMINDER
// =====================================================

const createReminder = async (req, res) => {
  try {
    const {
      payment_id,
      customer_name,
      reminder_date,
      reminder_type,
      message
    } = req.body;

    const result = await pool.query(
      `
      INSERT INTO payment_reminders
      (
        payment_id,
        customer_name,
        reminder_date,
        reminder_type,
        message
      )
      VALUES ($1,$2,$3,$4,$5)
      RETURNING *
      `,
      [
        payment_id,
        customer_name || null,
        reminder_date,
        reminder_type || null,
        message || null
      ]
    );

    return res.status(201).json({
      message: 'Payment reminder created successfully',
      reminder: result.rows[0]
    });

  } catch (err) {
    console.error('Create Reminder Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 9. GET PAYMENT REMINDERS
// =====================================================

const getReminders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM payment_reminders
      ORDER BY reminder_date ASC
    `);

    return res.json(result.rows);

  } catch (err) {
    console.error('Get Reminders Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 10. RECONCILE PAYMENT
// =====================================================

const reconcilePayment = async (req, res) => {
  try {
    const {
      payment_id,
      expected_amount,
      received_amount,
      reference_number,
      notes,
      reconciled_by
    } = req.body;

    const expected = Number(expected_amount);
    const received = Number(received_amount);

    if (Number.isNaN(expected) || Number.isNaN(received)) {
      return res.status(400).json({
        message: 'Valid expected and received amounts are required'
      });
    }

    const difference = expected - received;

    const status = difference === 0
      ? 'Matched'
      : 'Mismatch';

    const result = await pool.query(
      `
      INSERT INTO payment_reconciliations
      (
        payment_id,
        expected_amount,
        received_amount,
        difference,
        reconciliation_status,
        reference_number,
        notes,
        reconciled_by
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING *
      `,
      [
        payment_id,
        expected,
        received,
        difference,
        status,
        reference_number || null,
        notes || null,
        reconciled_by || null
      ]
    );

    return res.status(201).json({
      message: 'Payment reconciliation completed',
      reconciliation: result.rows[0]
    });

  } catch (err) {
    console.error('Reconcile Payment Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 11. GET RECONCILIATIONS
// =====================================================

const getReconciliations = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM payment_reconciliations
      ORDER BY id DESC
    `);

    return res.json(result.rows);

  } catch (err) {
    console.error('Get Reconciliations Error:', err);

    return res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// 12. RAZORPAY - CREATE PAYMENT ORDER
// =====================================================

const createPaymentOrder = async (req, res) => {
  try {
    const {
      invoice_id,
      customer_id,
      customer_name,
      customer_email,
      customer_mobile,
      amount
    } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({
        message: 'Valid payment amount is required'
      });
    }

    const order = await createOrder({
      amount: Number(amount),
      currency: 'INR',
      receipt: `invoice_${invoice_id || Date.now()}`,
      notes: {
        invoice_id: String(invoice_id || ''),
        customer_id: String(customer_id || ''),
        customer_name: customer_name || ''
      }
    });

    const result = await pool.query(
      `
      INSERT INTO payment_orders
      (
        invoice_id,
        customer_id,
        customer_name,
        customer_email,
        customer_mobile,
        gateway,
        gateway_order_id,
        amount,
        currency,
        status
      )
      VALUES
      (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10
      )
      RETURNING *
      `,
      [
        invoice_id || null,
        customer_id || null,
        customer_name || null,
        customer_email || null,
        customer_mobile || null,
        'RAZORPAY',
        order.id,
        Number(amount),
        'INR',
        'CREATED'
      ]
    );

    return res.status(201).json({
      message: 'Razorpay payment order created successfully',

      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency
      },

      paymentOrder: result.rows[0],

      key_id: process.env.RAZORPAY_KEY_ID
    });

  } catch (err) {
    console.error('Razorpay Create Order Error:', err);

    return res.status(500).json({
      message: 'Unable to create Razorpay payment order',
      error: err.message
    });
  }
};


// =====================================================
// 13. RAZORPAY - VERIFY PAYMENT
// =====================================================

const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: 'Razorpay payment verification details are required'
      });
    }

    const isValid = verifyPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature
    });

    if (!isValid) {
      await pool.query(
        `
        UPDATE payment_orders
        SET
          status = 'FAILED',
          failure_reason = 'Invalid Razorpay payment signature',
          updated_at = CURRENT_TIMESTAMP
        WHERE gateway_order_id = $1
        `,
        [razorpay_order_id]
      );

      return res.status(400).json({
        message: 'Invalid Razorpay payment signature'
      });
    }

    const orderResult = await pool.query(
      `
      SELECT *
      FROM payment_orders
      WHERE gateway_order_id = $1
      `,
      [razorpay_order_id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        message: 'Payment order not found'
      });
    }

    const paymentOrder = orderResult.rows[0];

    const updateResult = await pool.query(
      `
      UPDATE payment_orders
      SET
        gateway_payment_id = $1,
        signature = $2,
        status = 'PAID',
        paid_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE gateway_order_id = $3
      RETURNING *
      `,
      [
        razorpay_payment_id,
        razorpay_signature,
        razorpay_order_id
      ]
    );

    if (paymentOrder.invoice_id) {
      await pool.query(
        `
        UPDATE invoices
        SET
          payment_status = 'Paid',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        `,
        [paymentOrder.invoice_id]
      );
    }

    const existingPayment = await pool.query(
      `
      SELECT id
      FROM payments
      WHERE transaction_reference = $1
      `,
      [razorpay_payment_id]
    );

    if (existingPayment.rows.length === 0) {
      await pool.query(
        `
        INSERT INTO payments
        (
          invoice_id,
          customer_name,
          customer_email,
          customer_mobile,
          invoice_amount,
          paid_amount,
          due_amount,
          payment_date,
          payment_method,
          transaction_reference,
          status,
          notes
        )
        VALUES
        (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12
        )
        `,
        [
          paymentOrder.invoice_id,
          paymentOrder.customer_name,
          paymentOrder.customer_email,
          paymentOrder.customer_mobile,
          paymentOrder.amount,
          paymentOrder.amount,
          0,
          new Date(),
          'RAZORPAY',
          razorpay_payment_id,
          'Paid',
          `Razorpay Order: ${razorpay_order_id}`
        ]
      );
    }

    return res.json({
      message: 'Payment verified successfully',
      payment: updateResult.rows[0]
    });

  } catch (err) {
    console.error('Razorpay Verify Payment Error:', err);

    return res.status(500).json({
      message: 'Payment verification failed',
      error: err.message
    });
  }
};


// =====================================================
// 14. GET RAZORPAY PAYMENT ORDERS
// =====================================================

const getPaymentOrders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM payment_orders
      ORDER BY id DESC
    `);

    return res.json(result.rows);

  } catch (err) {
    console.error('Get Payment Orders Error:', err);

    return res.status(500).json({
      message: 'Unable to fetch payment orders',
      error: err.message
    });
  }
};


// =====================================================
// 15. GET RAZORPAY PAYMENT ORDER BY ID
// =====================================================

const getPaymentOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT *
      FROM payment_orders
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Payment order not found'
      });
    }

    return res.json(result.rows[0]);

  } catch (err) {
    console.error('Get Payment Order By ID Error:', err);

    return res.status(500).json({
      message: 'Unable to fetch payment order',
      error: err.message
    });
  }
};


// =====================================================
// EXPORT ALL CONTROLLERS
// =====================================================

module.exports = {
  receivePayment,
  getAllPayments,
  getPaymentById,
  getDuePayments,
  getPartialPayments,
  getPaidPayments,
  paymentSummary,
  createReminder,
  getReminders,
  reconcilePayment,
  getReconciliations,
  createPaymentOrder,
  verifyPayment,
  getPaymentOrders,
  getPaymentOrderById
};