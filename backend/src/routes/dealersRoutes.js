const express = require('express');
const router = express.Router();

const { createDealer, getAllDealers, getDealerById, updateDealer, deleteDealer, toggleDealerStatus } = require('../controllers/dealersController');
const verifyToken = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');

// Admin only
router.post('/', verifyToken, authorizeRoles('Admin'), createDealer);
router.get('/', verifyToken, authorizeRoles('Admin'), getAllDealers);
router.get('/:id', verifyToken, authorizeRoles('Admin'), getDealerById);
router.put('/:id', verifyToken, authorizeRoles('Admin'), updateDealer);
router.delete('/:id', verifyToken, authorizeRoles('Admin'), deleteDealer);
router.patch('/:id/status', verifyToken, authorizeRoles('Admin'), toggleDealerStatus);

module.exports = router;