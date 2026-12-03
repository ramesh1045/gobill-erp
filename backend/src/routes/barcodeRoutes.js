const express = require('express');

const router = express.Router();

const barcodeController =
  require('../controllers/barcodeController');


// Generate barcode
router.post(
  '/generate',
  barcodeController.generateBarcode
);


// Get barcode by product
router.get(
  '/product/:product_id',
  barcodeController.getBarcodeByProduct
);


// Scan barcode
router.get(
  '/scan/:barcode',
  barcodeController.scanBarcode
);


// Print barcode
router.get(
  '/print/:barcode',
  barcodeController.printBarcode
);


// Delete barcode
router.delete(
  '/:id',
  barcodeController.deleteBarcode
);


module.exports = router;