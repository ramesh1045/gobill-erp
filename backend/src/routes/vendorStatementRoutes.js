const express = require("express");
const router = express.Router();

const {
  getVendors,
  getStatement,
  exportExcel,
  exportPDF
} = require("../controllers/vendorStatementController");

router.get("/vendors", getVendors);
router.get("/export/excel", exportExcel);
router.get("/export/pdf", exportPDF);
router.get("/", getStatement);

module.exports = router;
