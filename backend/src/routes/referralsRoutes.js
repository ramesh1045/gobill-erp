const express = require('express');

const router = express.Router();
// GET /dealer/:dealerId: a Dealer can only list their own referrals.
const { ownRecordParam } = require('../middlewares/portalScope');
router.param('dealerId', ownRecordParam('dealer'));

const {
  createReferral,
  getAllReferrals,
  getDealerReferrals,
  getReferralById,
  updateReferral,
  deleteReferral,
  toggleReferralStatus,
  approveCommission,
  addPayout,
  getPayoutHistory,
  getMonthlySummary
} = require('../controllers/referralsController');

const verifyToken =
  require('../middlewares/authMiddleware');

const authorizeRoles =
  require('../middlewares/roleMiddleware');


// ======================================================
// ADMIN ROUTES
// ======================================================

router.post(
  '/',
  verifyToken,
  authorizeRoles('Admin'),
  createReferral
);

router.get(
  '/',
  verifyToken,
  authorizeRoles('Admin'),
  getAllReferrals
);

router.put(
  '/:id',
  verifyToken,
  authorizeRoles('Admin'),
  updateReferral
);

router.delete(
  '/:id',
  verifyToken,
  authorizeRoles('Admin'),
  deleteReferral
);

router.patch(
  '/:id/status',
  verifyToken,
  authorizeRoles('Admin'),
  toggleReferralStatus
);

router.patch(
  '/:id/approve',
  verifyToken,
  authorizeRoles('Admin'),
  approveCommission
);

router.post(
  '/payout',
  verifyToken,
  authorizeRoles('Admin'),
  addPayout
);

router.get(
  '/:id/payouts',
  verifyToken,
  authorizeRoles('Admin'),
  getPayoutHistory
);

router.get(
  '/:id/summary',
  verifyToken,
  authorizeRoles('Admin'),
  getMonthlySummary
);


// ======================================================
// DEALER ROUTE
// ======================================================

router.get(
  '/dealer/:dealerId',
  verifyToken,
  authorizeRoles('Dealer'),
  getDealerReferrals
);

router.get(
  '/:id',
  verifyToken,
  authorizeRoles('Admin'),
  getReferralById
);


module.exports = router;