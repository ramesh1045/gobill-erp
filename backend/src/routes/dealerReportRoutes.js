const express = require('express');

const router = express.Router();

const dealerReportController =
    require('../controllers/dealerReportController');


// Commission ledger
router.get(
    '/commission-ledger',
    dealerReportController.getCommissionLedger
);


// Pending payouts
router.get(
    '/pending-payouts',
    dealerReportController.getPendingPayouts
);


// Paid payouts
router.get(
    '/paid-payouts',
    dealerReportController.getPaidPayouts
);


// Summary
router.get(
    '/summary',
    dealerReportController.getDealerCommissionSummary
);


module.exports = router;