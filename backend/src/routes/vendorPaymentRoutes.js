const express = require("express");
const router = express.Router();

const {
  getSummary,
  getPayments,
  createInvoice,
  getPaymentById,
  payInvoice,
  exportPayments
} = require("../controllers/vendorPaymentController");

router.get("/summary", getSummary);
router.get("/export", exportPayments);
router.get("/", getPayments);
router.post("/", createInvoice);
router.post("/:id/pay", payInvoice);
router.get("/:id", getPaymentById);

module.exports = router;
