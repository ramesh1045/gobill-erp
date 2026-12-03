const express = require('express');

const router = express.Router();

const paymentController = require('../controllers/paymentController');


// =====================================================
// NORMAL PAYMENT ROUTES
// =====================================================

router.post(
  '/receive',
  paymentController.receivePayment
);

router.get(
  '/summary',
  paymentController.paymentSummary
);

router.get(
  '/due',
  paymentController.getDuePayments
);

router.get(
  '/partial',
  paymentController.getPartialPayments
);

router.get(
  '/paid',
  paymentController.getPaidPayments
);

router.post(
  '/reminder',
  paymentController.createReminder
);

router.get(
  '/reminders',
  paymentController.getReminders
);

router.post(
  '/reconcile',
  paymentController.reconcilePayment
);

router.get(
  '/reconciliations',
  paymentController.getReconciliations
);


// =====================================================
// RAZORPAY PAYMENT ROUTES
// =====================================================

router.post(
  '/create-order',
  paymentController.createPaymentOrder
);

router.post(
  '/verify',
  paymentController.verifyPayment
);

router.get(
  '/orders',
  paymentController.getPaymentOrders
);

router.get(
  '/orders/:id',
  paymentController.getPaymentOrderById
);


// =====================================================
// GET ALL NORMAL PAYMENTS
// =====================================================

router.get(
  '/',
  paymentController.getAllPayments
);


// =====================================================
// GET NORMAL PAYMENT BY ID
// KEEP THIS LAST
// =====================================================

router.get(
  '/:id',
  paymentController.getPaymentById
);


module.exports = router;