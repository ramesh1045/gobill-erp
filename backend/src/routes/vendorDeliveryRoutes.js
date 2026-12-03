const express = require("express");
const router = express.Router();

const {
  getDeliveries,
  getSummary,
  createDelivery,
  updateDeliveryStatus,
  confirmDelivery,
  exportDeliveries,
} = require("../controllers/vendorDeliveryController");

router.get("/summary", getSummary);
router.get("/export", exportDeliveries);
router.get("/", getDeliveries);
router.post("/", createDelivery);
router.patch("/:id/status", updateDeliveryStatus);
router.post("/:id/confirm", confirmDelivery);

module.exports = router;
