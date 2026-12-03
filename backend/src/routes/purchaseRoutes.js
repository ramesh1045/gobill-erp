
const express = require("express");
const router = express.Router();

const {
  getDropdowns,
  getPurchases,
  createPurchase,
  getPurchaseById,
  exportPurchases
} = require("../controllers/purchaseController");

router.get("/dropdowns", getDropdowns);
router.get("/export", exportPurchases);
router.get("/", getPurchases);
router.post("/", createPurchase);
router.get("/:id", getPurchaseById);

module.exports = router;
