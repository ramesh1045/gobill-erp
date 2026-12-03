const express = require('express');

const router = express.Router();

const verifyToken =
    require('../middlewares/authMiddleware');

const {
    getSubscriptionPage,
    requestRenewal,
    getCurrentSubscription,
    getPlanFeatures,
    getAvailablePlans,
    requestPlan,
    getInvoiceHistory
} = require('../controllers/subscriptionController');


/*
    Subscription & Plan main page
*/
router.get(
    '/',
    verifyToken,
    getSubscriptionPage
);


/*
    Current subscription
*/
router.get(
    '/current',
    verifyToken,
    getCurrentSubscription
);


/*
    Plan features and limits
*/
router.get(
    '/features',
    verifyToken,
    getPlanFeatures
);


/*
    Available plans
*/
router.get(
    '/plans',
    verifyToken,
    getAvailablePlans
);


/*
    Invoice history
*/
router.get(
    '/invoices',
    verifyToken,
    getInvoiceHistory
);


/*
    Request renewal
*/
router.post(
    '/renewal-request',
    verifyToken,
    requestRenewal
);


/*
    Compare & request plan
*/
router.post(
    '/plan-request',
    verifyToken,
    requestPlan
);


module.exports = router;