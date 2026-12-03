const express = require('express');
const router = express.Router();

const tariffPlansController = require('../controllers/tariffPlansController');
const authorizeRoles = require('../middlewares/roleMiddleware');

// Every signed-in user may read plans and pricing (config/routes.js). These
// paths list customers' subscriptions, so they stay Admin-only.
const CUSTOMER_DATA = ['/dashboard', '/validity', '/subscriptions', '/export'];
router.use(CUSTOMER_DATA, authorizeRoles('Admin'));

// Dropdowns
router.get('/dropdowns', tariffPlansController.getDropdowns);

// Dashboard
router.get('/dashboard', tariffPlansController.getDashboard);

// Plans
router.get('/plans', tariffPlansController.getPlans);
router.post('/plans', tariffPlansController.createPlan);
router.get('/plans/:id', tariffPlansController.getPlanById);
router.put('/plans/:id', tariffPlansController.updatePlan);
router.post('/plans/:id/duplicate', tariffPlansController.duplicatePlan);
router.patch('/plans/:id/status', tariffPlansController.changePlanStatus);
router.delete('/plans/:id', tariffPlansController.deletePlan);

// Feature Matrix
router.get('/feature-matrix', tariffPlansController.getFeatureMatrix);
router.put('/feature-matrix', tariffPlansController.updateFeatureMatrix);

// Validity
router.get('/validity', tariffPlansController.getValidity);
router.put('/validity/:id', tariffPlansController.updateValidity);

// Subscriptions
router.get('/subscriptions', tariffPlansController.getSubscriptions);
router.get('/subscriptions/filters', tariffPlansController.getSubscriptionFilters);
router.post('/subscriptions/:id/upgrade', tariffPlansController.upgradeSubscription);
router.post('/subscriptions/:id/downgrade', tariffPlansController.downgradeSubscription);
router.post('/subscriptions/:id/renew', tariffPlansController.renewSubscription);
router.patch('/subscriptions/:id/suspend', tariffPlansController.suspendSubscription);

// Pricing
router.get('/pricing', tariffPlansController.getPricing);

// Export
router.get('/export/plans', tariffPlansController.exportPlans);
router.get('/export/subscriptions', tariffPlansController.exportSubscriptions);

module.exports = router;