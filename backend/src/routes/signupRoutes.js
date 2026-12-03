const express = require('express');

const router = express.Router();
const controller = require('../controllers/signupController');

// Admin only (config/routes.js).
router.get('/', controller.list);
router.patch('/:id', controller.decide);

module.exports = router;
