const express = require('express');

const router = express.Router();

const controller =
    require('../controllers/featureRequestController');

const authorizeRoles = require('../middlewares/roleMiddleware');
const { ownRecordParam, ownedRowParam } = require('../middlewares/portalScope');

// Admin/Staff see every request. A Referral sees and edits only their own:
// :referral_id must be their profile, and :id must be one of their requests.
router.param('referral_id', ownRecordParam('referral', { bypassRoles: ['Admin', 'Staff'] }));
router.param('id', ownedRowParam({
    table: 'feature_requests',
    owners: { Referral: { column: 'referral_id', kind: 'referral' } },
    notFound: 'Feature request not found',
}));


// =====================================================
// REFERRAL FEATURE REQUEST SUMMARY
// =====================================================

router.get(
    '/referral/:referral_id/summary',
    controller.getReferralFeatureRequestSummary
);


router.get(
    '/referral/:referral_id',
    controller.getReferralFeatureRequests
);


// =====================================================
// CREATE FEATURE REQUEST
// =====================================================

router.post(
    '/referral/:referral_id',
    controller.createFeatureRequest
);


// =====================================================
// GET SINGLE REQUEST
// =====================================================

router.get(
    '/:id',
    controller.getFeatureRequestById
);


// =====================================================
// UPDATE FEATURE REQUEST
// =====================================================

router.put(
    '/:id',
    controller.updateFeatureRequest
);


// =====================================================
// UPDATE STATUS
// =====================================================

router.patch(
    '/:id/status',
    authorizeRoles('Admin', 'Staff'),
    controller.updateFeatureRequestStatus
);


// =====================================================
// REQUEST HISTORY
// =====================================================

router.get(
    '/:id/history',
    controller.getFeatureRequestHistory
);


module.exports = router;