const express = require('express');

const router = express.Router();

const reportsController =
    require('../controllers/reportsController');


// =====================================================
// SALES REPORT
// =====================================================

router.get(
    '/sales',
    reportsController.getSalesReport
);

router.get(
    '/sales/export',
    reportsController.exportSalesReport
);


// =====================================================
// PURCHASE REPORT
// =====================================================

router.get(
    '/purchases',
    reportsController.getPurchaseReport
);

router.get(
    '/purchases/export',
    reportsController.exportPurchaseReport
);


// =====================================================
// STOCK REPORT
// =====================================================

router.get(
    '/stock',
    reportsController.getStockReport
);

router.get(
    '/stock/summary',
    reportsController.getStockSummary
);

router.get(
    '/stock/list',
    reportsController.getStockList
);

router.get(
    '/stock/export',
    reportsController.exportStockReport
);

// =====================================================
// GST REPORT
// =====================================================

router.get(
    '/gst/summary',
    reportsController.getGSTSummary
);

router.get(
    '/gst/list',
    reportsController.getGSTList
);

router.get(
    '/gst/export',
    reportsController.exportGSTReport
);



module.exports = router;

