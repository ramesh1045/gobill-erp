const express = require("express");
const router = express.Router();

const controller = require("../controllers/vendorPurchaseOrderController");

router.get("/dropdowns", controller.getDropdowns);
router.get("/", controller.getAll);
router.post("/", controller.create);
router.get("/:id", controller.getById);
router.patch("/:id/status", controller.updateStatus);

module.exports = router;