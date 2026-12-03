const express = require('express');

const router = express.Router();

const referralBankController =
    require('../controllers/referralBankController');


// ======================================================
// GET BANK DETAILS PAGE
// ======================================================

router.get(
    '/:referrerId/bank-details',
    referralBankController.getBankDetails
);


// ======================================================
// ADD / UPDATE BANK DETAILS
// ======================================================

router.put(
    '/:referrerId/bank-details',
    referralBankController.updateBankDetails
);


module.exports = router;