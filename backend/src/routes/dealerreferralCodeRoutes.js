const express = require('express');
const router = express.Router();

const controller = require('../controllers/dealerreferralCode');

router.get('/dropdowns', controller.getDropdowns);

router.get('/dashboard', controller.getDashboard);

router.get('/codes', controller.getCodes);

router.get('/codes/export', controller.exportCodes);

router.get('/codes/:id', controller.getCodeById);

router.post('/codes', controller.generateCode);

router.put('/codes/:id', controller.updateCode);

router.patch('/codes/:id/status', controller.updateCodeStatus);

router.post('/codes/:id/regenerate', controller.regenerateCode);

router.get('/activity', controller.getActivity);

router.get('/commission-link', controller.getCommissionLink);

module.exports = router;