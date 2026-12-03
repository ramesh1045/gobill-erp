const express = require('express');

const router = express.Router();

const gstReportController =
    require('../controllers/gstReportController');


// GSTR-1
router.get(
    '/gstr1',
    gstReportController.getGSTR1Report
);


// GSTR-3B
router.get(
    '/gstr3b',
    gstReportController.getGSTR3BSummary
);


module.exports = router;