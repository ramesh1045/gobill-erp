const express = require("express");
const router = express.Router();

const {
  getAllPayouts,
  getPayoutById,
  getPayoutsByDealer,
  getPayoutSummary,
  createPayout,
  updatePayout
} = require("../controllers/payoutController");

// Summary
router.get("/summary", getPayoutSummary);

// Dealer payouts
router.get("/dealer/:dealer_id", getPayoutsByDealer);

// All payouts
router.get("/", getAllPayouts);

// Single payout
router.get("/:id", getPayoutById);

// Create payout
router.post("/", createPayout);

// Update payout
router.put("/:id", updatePayout);

module.exports = router;