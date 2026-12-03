const express = require('express');

const router = express.Router();

const {
    getBackupTariffDashboard,
    getBackupTariffById,
    createBackupTariff,
    updateBackupStatus
} = require('../controllers/backupTariffController');

const verifyToken = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');
const { attachOwnRecord } = require('../middlewares/portalScope');

// Admin/Staff see and manage every record. A Referral reads only the records
// of their own referrals (the controller forces referral_id to their profile).
const READERS = authorizeRoles('Admin', 'Staff', 'Referral');
const WRITERS = authorizeRoles('Admin', 'Staff');


/*
    GET dashboard
*/
router.get(
    '/dashboard',
    verifyToken,
    READERS,
    attachOwnRecord('referral'),
    getBackupTariffDashboard
);


/*
    GET single record
*/
router.get(
    '/:id',
    verifyToken,
    READERS,
    attachOwnRecord('referral'),
    getBackupTariffById
);


/*
    CREATE record
*/
router.post(
    '/',
    verifyToken,
    WRITERS,
    createBackupTariff
);


/*
    UPDATE backup
*/
router.patch(
    '/:id/backup',
    verifyToken,
    WRITERS,
    updateBackupStatus
);


module.exports = router;
