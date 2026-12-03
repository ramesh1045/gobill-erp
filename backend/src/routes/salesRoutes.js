
const express = require("express");
const router = express.Router();
const sales = require("../controllers/salesController");

// Dropdown values used by both forms
router.get("/options", sales.getOptions);

// Invoices
router.get("/invoices/export", sales.exportInvoices);
router.get("/invoices", sales.listInvoices);
router.post("/invoices", sales.createInvoice);
router.get("/invoices/:id", sales.getInvoice);

// Estimates
router.get("/estimates/export", sales.exportEstimates);
router.get("/estimates", sales.listEstimates);
router.post("/estimates", sales.createEstimate);
router.get("/estimates/:id", sales.getEstimate);

module.exports = router;
