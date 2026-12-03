const express = require('express');

const router = express.Router();

const salesReportController =
    require('../controllers/salesReportController');


// ==============================================
// DAILY SALES REPORT
// ==============================================

router.get(
    '/daily',
    salesReportController.getDailySalesReport
);


// ==============================================
// MONTHLY SALES REPORT
// ==============================================

router.get(
    '/monthly',
    salesReportController.getMonthlySalesReport
);


// ==============================================
// YEARLY SALES REPORT
// ==============================================

router.get(
    '/yearly',
    salesReportController.getYearlySalesReport
);


// ==============================================
// SALES SUMMARY
// ==============================================

router.get(
    '/summary',
    salesReportController.getSalesSummary
);


module.exports = router;