const express = require("express");
const router = express.Router();

const production = require("../controllers/productionController");

router.get("/dashboard", production.dashboard);
router.get("/export", production.exportProduction);

// Production Orders
router.get("/orders", production.getOrders);
router.get("/orders/:id", production.getOrderById);
router.post("/orders", production.createOrder);
router.put("/orders/:id", production.updateOrder);
router.delete("/orders/:id", production.deleteOrder);

// Bill of Materials
router.get("/bom", production.getBom);
router.get("/bom/:id", production.getBomById);
router.post("/bom", production.createBom);
router.put("/bom/:id", production.updateBom);
router.delete("/bom/:id", production.deleteBom);

// Raw Materials
router.get("/raw-materials", production.getRawMaterials);
router.get("/raw-materials/:id", production.getRawMaterialById);
router.post("/raw-materials", production.createRawMaterial);
router.put("/raw-materials/:id", production.updateRawMaterial);
router.delete("/raw-materials/:id", production.deleteRawMaterial);

// Work Orders
router.get("/work-orders", production.getWorkOrders);
router.get("/work-orders/:id", production.getWorkOrderById);
router.post("/work-orders", production.createWorkOrder);
router.put("/work-orders/:id", production.updateWorkOrder);
router.delete("/work-orders/:id", production.deleteWorkOrder);

// Planning
router.get("/planning", production.getPlanning);
router.get("/planning/:id", production.getPlanById);
router.post("/planning", production.createPlan);
router.put("/planning/:id", production.updatePlan);
router.delete("/planning/:id", production.deletePlan);

// Finished Goods
router.get("/finished-goods", production.getFinishedGoods);
router.get("/finished-goods/:id", production.getFinishedGoodById);
router.post("/finished-goods", production.createFinishedGood);
router.put("/finished-goods/:id", production.updateFinishedGood);
router.delete("/finished-goods/:id", production.deleteFinishedGood);

module.exports = router;