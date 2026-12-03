const express = require('express');

const router = express.Router();

const dealerCommissionController =
    require('../controllers/dealerCommissionController');

// Approve / reject steps and locks.
const approvals = require('../controllers/dealerApprovalsController');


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
    approvals.startPending,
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
    approvals.noStatusChange,
    approvals.pendingCommissionOnly,
    dealerCommissionController.updateCommission
);


// =====================================================
// UPDATE STATUS
// =====================================================

router.patch(
    '/:id/status',
    approvals.setCommissionStatus
);


// =====================================================
// DELETE COMMISSION
// =====================================================

router.delete(
    '/:id',
    approvals.pendingCommissionOnly,
    dealerCommissionController.deleteCommission
);


module.exports = router;