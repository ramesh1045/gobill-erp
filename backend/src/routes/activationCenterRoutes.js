const express = require("express");
const router = express.Router();

const controller = require("../controllers/activationCenterController");

router.get("/dropdowns", controller.getDropdowns);
router.get("/summary", controller.getSummary);

router.get("/:type/export", controller.exportRequests);
router.post("/:type/bulk-approve", controller.bulkApprove);
router.post("/:type/bulk-reject", controller.bulkReject);

router.get("/:type", controller.getRequests);
router.post("/:type", controller.createRequest);

router.patch("/:type/:id/approve", controller.approveRequest);
router.patch("/:type/:id/reject", controller.rejectRequest);

module.exports = router;