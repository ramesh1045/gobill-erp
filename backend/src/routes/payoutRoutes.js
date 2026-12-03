const express = require("express");
const router = express.Router();
// Approving and paying goes through /api/dealer-approvals.
const approvals = require("../controllers/dealerApprovalsController");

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
router.post("/", approvals.startPending, createPayout);

// Update payout
router.put("/:id", approvals.noStatusChange, updatePayout);

module.exports = router;