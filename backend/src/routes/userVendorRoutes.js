const express = require("express");

const router = express.Router();
// Admin/Staff: any customer. Dealer: own customers. User: own record.
const { customerAccessParam } = require('../middlewares/portalScope');
router.param('customerId', customerAccessParam());

const {
    getUserVendors,
    exportUserVendors
} = require("../controllers/userVendorController");

const verifyToken = require("../middlewares/authMiddleware");


// ======================================================
// VENDORS
// ======================================================
router.get(
    "/vendors/:customerId",
    verifyToken,
    getUserVendors
);


// ======================================================
// EXPORT
// ======================================================
router.get(
    "/vendors/:customerId/export",
    verifyToken,
    exportUserVendors
);


module.exports = router;