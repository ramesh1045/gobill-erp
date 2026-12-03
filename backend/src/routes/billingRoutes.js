const express = require('express');

const router = express.Router();

const billingController =
    require('../controllers/billingController');


// =====================================================
// DROPDOWN OPTIONS
// =====================================================

router.get(
    '/options',
    billingController.getBillingOptions
);


// =====================================================
// BILLING LIST + SUMMARY
// =====================================================

router.get(
    '/',
    billingController.getBillingDocuments
);


// =====================================================
// EXPORT
// =====================================================

router.get(
    '/export',
    billingController.exportBillingDocuments
);


// =====================================================
// CREATE
// =====================================================

router.post(
    '/',
    billingController.createBillingDocument
);


// =====================================================
// GET ONE
// =====================================================

router.get(
    '/:id',
    billingController.getBillingDocumentById
);


// =====================================================
// UPDATE
// =====================================================

router.put(
    '/:id',
    billingController.updateBillingDocument
);


module.exports = router;