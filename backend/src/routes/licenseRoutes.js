const express = require('express');
const router = express.Router();

const controller = require('../controllers/licenseController');

// Dropdown options
router.get('/options', controller.getOptions);

// Other license pages
router.get('/assignments', controller.getAssignments);
router.get('/activations', controller.getActivations);
router.get('/renewals', controller.getRenewals);
router.get('/history', controller.getHistory);

// Main license list
router.get('/', controller.getLicenses);

// Generate license
router.post('/', controller.generateLicense);

// License actions
router.put('/:id/assign', controller.assignLicense);
router.put('/:id/change-plan', controller.changePlan);
router.put('/:id/renew', controller.renewLicense);
router.put('/:id/deactivate', controller.deactivateLicense);
router.put('/:id/activate', controller.activateLicense);
router.put('/:id/suspend', controller.suspendLicense);
router.put('/:id/revoke', controller.revokeLicense);
router.put('/:id/regenerate-key', controller.regenerateLicenseKey);

// Edit and view
router.put('/:id', controller.updateLicense);
router.get('/:id', controller.getLicenseById);

module.exports = router;