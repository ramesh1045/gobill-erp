const express = require('express');

const router = express.Router();

const estimateController =
  require('../controllers/estimateController');


// Create
router.post(
  '/',
  estimateController.createEstimate
);


// Get all
router.get(
  '/',
  estimateController.getAllEstimates
);


// Expired
router.get(
  '/expired',
  estimateController.getExpiredEstimates
);


// Get by ID
router.get(
  '/:id',
  estimateController.getEstimateById
);


// Approve
router.put(
  '/:id/approve',
  estimateController.approveEstimate
);


// Reject
router.put(
  '/:id/reject',
  estimateController.rejectEstimate
);


// Convert to invoice
router.post(
  '/:id/convert-to-invoice',
  estimateController.convertToInvoice
);


module.exports = router;