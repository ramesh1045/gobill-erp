const express = require('express');

const router = express.Router();
// A Referral can only open their own :referralId (Admin can open any).
const { ownRecordParam } = require('../middlewares/portalScope');
router.param('referralId', ownRecordParam('referral'));

const referralDashboardController =
    require('../controllers/referralDashboardController');

const verifyToken =
    require('../middlewares/authMiddleware');

const authorizeRoles =
    require('../middlewares/roleMiddleware');


// =====================================================
// REFERRAL DASHBOARD
// =====================================================

router.get(
    '/:referralId/dashboard',
    verifyToken,
    authorizeRoles('Referral'),
    referralDashboardController.getReferralDashboard
);


// =====================================================
// REFERRAL LINK
// =====================================================

router.get(
    '/:referralId/referral-link',
    verifyToken,
    authorizeRoles('Referral'),
    referralDashboardController.getReferralLink
);


module.exports = router;