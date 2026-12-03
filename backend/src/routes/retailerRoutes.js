
const express = require("express");
const router = express.Router();

const retailer = require("../controllers/retailerController");

router.get("/", retailer.getRetailers);
router.get("/referrals", retailer.getReferrals);
router.get("/wallet", retailer.getWallets);
router.get("/commission", retailer.getCommission);
router.get("/targets", retailer.getTargets);
router.get("/incentives", retailer.getIncentives);

router.post("/", retailer.createRetailer);
router.post("/:id/referrals", retailer.addReferral);
router.post("/:id/wallet", retailer.walletTransaction);
router.post("/commission/rules", retailer.addCommissionRule);
router.post("/targets", retailer.addTarget);
router.post("/incentives/rules", retailer.addIncentiveRule);

router.get("/:id", retailer.getRetailer);
router.put("/:id", retailer.updateRetailer);
router.delete("/:id", retailer.deleteRetailer);

module.exports = router;
