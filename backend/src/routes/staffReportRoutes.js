const express = require('express');

const router = express.Router();

const staffReportController = require(
    '../controllers/staffReportController'
);


// STAFF PERFORMANCE

router.get(
    '/performance',
    staffReportController.getStaffPerformance
);


// STAFF CALLS

router.get(
    '/calls',
    staffReportController.getStaffCalls
);


// STAFF CLOSURES

router.get(
    '/closures',
    staffReportController.getStaffClosures
);


module.exports = router;