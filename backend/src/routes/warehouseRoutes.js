const express = require("express");
const router = express.Router();

const {
  getWarehouses,
  createWarehouse,
  getInventory
} = require("../controllers/warehouseController");

router.get("/", getWarehouses);
router.post("/", createWarehouse);
router.get("/inventory", getInventory);

module.exports = router;