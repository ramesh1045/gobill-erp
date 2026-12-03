const express = require("express");
const router = express.Router();

const controller = require("../controllers/callLogController");

router.get("/options", controller.getOptions);
router.get("/export", controller.exportCallLogs);
router.get("/", controller.getCallLogs);
router.post("/", controller.createCallLog);
router.get("/:id", controller.getCallLogById);
router.put("/:id", controller.updateCallLog);

module.exports = router;
