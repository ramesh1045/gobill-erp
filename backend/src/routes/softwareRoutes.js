const express = require("express");

const router = express.Router();

const softwareController = require(
    "../controllers/softwareController"
);


// Page data
router.get(
    "/",
    softwareController.getSoftwareDownloads
);


// Download must come BEFORE /:id
router.get(
    "/:id/download",
    softwareController.downloadSoftware
);


// View / eye icon
router.get(
    "/:id",
    softwareController.getSoftwareById
);


module.exports = router;