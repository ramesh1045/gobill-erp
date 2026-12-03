const express = require('express');
const router = express.Router();

const offerController = require('../controllers/offerManagementController');

// Dropdowns
router.get('/dropdowns', offerController.getOfferDropdowns);

// Dashboard summary
router.get('/summary', offerController.getOfferSummary);

// Analytics
router.get('/analytics', offerController.getOfferAnalytics);

// Reaching limit
router.get('/reaching-limit', offerController.getOffersReachingLimit);

// Export
router.get('/export', offerController.exportOffers);

// Offer list
router.get('/', offerController.getOffers);

// Create offer
router.post('/', offerController.createOffer);

// Offer details
router.get('/:id', offerController.getOfferById);

// Edit offer
router.put('/:id', offerController.updateOffer);

// Duplicate offer
router.post('/:id/duplicate', offerController.duplicateOffer);

// Pause / Activate / Schedule / Draft
router.patch('/:id/status', offerController.updateOfferStatus);

// Delete offer
router.delete('/:id', offerController.deleteOffer);

// Record actual redemption from invoice flow
router.post('/redemptions', offerController.recordRedemption);

module.exports = router;