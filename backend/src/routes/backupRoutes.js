const express = require('express');

const router = express.Router();

const backupController =
    require('../controllers/backupController');


// Manual backup
router.post(
    '/manual',
    backupController.createManualBackup
);

router.post(
    '/:id/restore',
    backupController.restoreBackup
);


// Backup history
router.get(
    '/',
    backupController.getBackups
);


// Download backup
router.get(
    '/:id/download',
    backupController.downloadBackup
);

// Get backup by ID
router.get(
    '/:id',
    backupController.getBackupById
);



module.exports = router;