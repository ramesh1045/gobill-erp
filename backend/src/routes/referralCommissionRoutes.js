const express = require('express');

const router = express.Router();

const referralCommissionController =
  require('../controllers/referralCommissionController');


// ======================================================
// CALCULATE COMMISSION
// ======================================================

router.post(
  '/calculate',
  referralCommissionController.calculateCommission
);


// ======================================================
// COMPLETE COMMISSION PAGE
// ======================================================

router.get(
  '/page/:referrerId',
  referralCommissionController.getCommissionPage
);


// ======================================================
// COMMISSION DASHBOARD
// ======================================================

router.get(
  '/dashboard/:referrerId',
  referralCommissionController.getCommissionDashboard
);


// ======================================================
// COMMISSION STATUS
// ======================================================

router.get(
  '/status/:referrerId',
  referralCommissionController.getCommissionStatus
);


// ======================================================
// PAYOUT HISTORY
// ======================================================

router.get(
  '/payouts/:referrerId',
  referralCommissionController.getPayoutHistory
);


// ======================================================
// SINGLE COMMISSION
// ======================================================

router.get(
  '/:id',
  referralCommissionController.getCommissionById
);


module.exports = router;