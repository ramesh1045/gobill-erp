const express = require("express");
const router = express.Router();
const leadController = require("../controllers/leadController");

router.get("/export", leadController.exportLeads);
router.get("/", leadController.getLeads);
router.post("/", leadController.createLead);
router.get("/:id", leadController.getLeadById);
router.put("/:id", leadController.updateLead);
router.patch("/:id/stage", leadController.updateLeadStage);

module.exports = router;