const express = require('express');
const router = express.Router();

const {
    getPerformance
} = require('../controllers/performanceController');

router.get('/', getPerformance);

module.exports = router;