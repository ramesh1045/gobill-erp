const express = require('express');

const router = express.Router();
// A Dealer can only open their own :dealerId.
const { ownRecordParam } = require('../middlewares/portalScope');
router.param('dealerId', ownRecordParam('dealer'));

const dealerDashboardController =
    require('../controllers/dealerDashboardController');

const verifyToken =
    require('../middlewares/authMiddleware');

const authorizeRoles =
    require('../middlewares/roleMiddleware');


// ======================================================
// DEALER DASHBOARD
// ======================================================

router.get(
    '/:dealerId/dashboard',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerDashboard
);


// ======================================================
// DEALER PROFILE
// ======================================================

router.get(
    '/:dealerId/profile',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerProfile
);


// ======================================================
// CUSTOMERS
// ======================================================

// Get all customers
router.get(
    '/:dealerId/customers',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerCustomers
);


// Get single customer
router.get(
    '/:dealerId/customers/:customerId',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getCustomerById
);


// Create customer
router.post(
    '/:dealerId/customers',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.createCustomer
);


// Update customer
router.put(
    '/:dealerId/customers/:customerId',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.updateCustomer
);


// Delete customer
router.delete(
    '/:dealerId/customers/:customerId',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.deleteCustomer
);


// ======================================================
// COMMISSIONS
// ======================================================

router.get(
    '/:dealerId/commissions',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerCommissions
);


// ======================================================
// PAYOUTS
// ======================================================

router.get(
    '/:dealerId/payouts',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerPayouts
);

// Request a payout of approved commission. Created as Pending; an Admin
// approves and pays it (/api/payouts).
router.post(
    '/:dealerId/payout-requests',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.requestPayout
);


// ======================================================
// LICENSES
// ======================================================

router.get(
    '/:dealerId/licenses',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerLicenses
);


// ======================================================
// REFERRALS
// ======================================================

router.get(
    '/:dealerId/referrals',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerReferrals
);


// ======================================================
// OFFERS
// ======================================================

router.get(
    '/:dealerId/offers',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerOffers
);


// ======================================================
// NOTIFICATIONS
// ======================================================

router.get(
    '/:dealerId/notifications',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerNotifications
);


// ======================================================
// SALES & BILLING
// ======================================================

router.get(
    '/:dealerId/sales-billing',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerSalesBilling
);


// ======================================================
// FOLLOW UPS
// ======================================================

router.get(
    '/:dealerId/follow-ups',
    verifyToken,
    authorizeRoles('Dealer'),
    dealerDashboardController.getDealerFollowUps
);


module.exports = router;