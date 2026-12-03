const express = require('express');

const router = express.Router();

const dashboardAnalyticsController = require(
    '../controllers/dashboardAnalyticsController'
);


// =====================================================
// GET DASHBOARD ANALYTICS
// =====================================================

router.get(
    '/',
    dashboardAnalyticsController.getDashboardAnalytics
);


module.exports = router;