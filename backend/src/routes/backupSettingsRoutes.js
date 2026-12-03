const express = require("express");

const router = express.Router();

const backupSettingsController = require(
    "../controllers/backupSettingsController"
);


// GET BACKUP SETTINGS
router.get(
    "/",
    backupSettingsController.getBackupSettings
);


// LOCAL BACKUPS ON / OFF
router.patch(
    "/local-backups",
    backupSettingsController.updateLocalBackups
);


// AUTOMATIC BACKUPS ON / OFF
router.patch(
    "/automatic-backups",
    backupSettingsController.updateAutomaticBackups
);


// GOOGLE DRIVE CONNECT / DISCONNECT
router.patch(
    "/google-drive",
    backupSettingsController.updateGoogleDrive
);


// ONEDRIVE CONNECT / DISCONNECT
router.patch(
    "/onedrive",
    backupSettingsController.updateOneDrive
);


module.exports = router;