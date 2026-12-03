const express = require('express');
const router = express.Router();

const {
    getStaffDashboard
} = require('../controllers/staffDashboardController');

router.get('/', getStaffDashboard);

module.exports = router;