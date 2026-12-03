const express = require('express');

const router = express.Router();

const stockController =
    require('../controllers/stockController');

router.post(
    '/opening',
    stockController.openingStock
);

router.post(
    '/purchase',
    stockController.purchaseStock
);

router.post(
    '/sale',
    stockController.saleStock
);

router.post(
    '/adjustment',
    stockController.adjustment
);

router.post(
    '/transfer',
    stockController.transferStock
);

router.get(
    '/',
    stockController.getAllStock
);

router.get(
    '/low-stock',
    stockController.lowStock
);

router.get(
    '/product/:productId',
    stockController.getProductStock
);

router.get(
    '/transactions',
    stockController.getTransactions
);


module.exports = router;