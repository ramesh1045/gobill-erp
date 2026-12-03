const express = require('express');

const router = express.Router();
const controller = require('../controllers/dealerApprovalsController');

// Admin only (config/routes.js).
router.get('/', controller.list);
router.patch('/commissions/:id/status', controller.setCommissionStatus);
router.patch('/payouts/:id/status', controller.setPayoutStatus);

module.exports = router;
