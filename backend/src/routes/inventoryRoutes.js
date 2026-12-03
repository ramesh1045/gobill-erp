const express = require('express');

const router = express.Router();

const inventoryController =
    require('../controllers/inventoryController');


// =====================================================
// INVENTORY / STOCK
// =====================================================

// Search + Status + Summary + List
router.get(
    '/',
    inventoryController.getInventory
);


// Barcode scan/search
router.get(
    '/barcode/:barcode',
    inventoryController.getByBarcode
);


// Create New Item
router.post(
    '/',
    inventoryController.createInventoryItem
);


// Get Item
router.get(
    '/:id',
    inventoryController.getInventoryItem
);


// Update Item
router.put(
    '/:id',
    inventoryController.updateInventoryItem
);


// + / - Stock
router.patch(
    '/:id/stock',
    inventoryController.adjustStock
);


module.exports = router;