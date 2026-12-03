const express = require("express");

const router = express.Router();

const backupStatusController = require(
    "../controllers/backupStatusController"
);


// Backup Status
router.get(
    "/",
    backupStatusController.getBackupStatus
);


// Export CSV
router.get(
    "/export/csv",
    backupStatusController.exportCSV
);


// Export Excel
router.get(
    "/export/excel",
    backupStatusController.exportExcel
);


// Export PDF
router.get(
    "/export/pdf",
    backupStatusController.exportPDF
);


module.exports = router;