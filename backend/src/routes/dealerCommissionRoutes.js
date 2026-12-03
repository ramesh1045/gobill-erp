const express = require('express');

const router = express.Router();

const dealerCommissionController =
    require('../controllers/dealerCommissionController');


// =====================================================
// COMMISSION SUMMARY
// =====================================================

router.get(
    '/summary',
    dealerCommissionController.getCommissionSummary
);


// =====================================================
// GET ALL COMMISSIONS
// =====================================================

router.get(
    '/',
    dealerCommissionController.getAllCommissions
);


// =====================================================
// CREATE COMMISSION
// =====================================================

router.post(
    '/',
    dealerCommissionController.createCommission
);


// =====================================================
// GET COMMISSION BY ID
// =====================================================

router.get(
    '/:id',
    dealerCommissionController.getCommissionById
);


// =====================================================
// UPDATE COMMISSION
// =====================================================

router.put(
    '/:id',
    dealerCommissionController.updateCommission
);


// =====================================================
// UPDATE STATUS
// =====================================================

router.patch(
    '/:id/status',
    dealerCommissionController.updateCommissionStatus
);


// =====================================================
// DELETE COMMISSION
// =====================================================

router.delete(
    '/:id',
    dealerCommissionController.deleteCommission
);


module.exports = router;