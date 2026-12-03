const express = require('express');
const router = express.Router();

const { getStaffSettings } = require('../controllers/staffSettingsController');
const verifyToken = require('../middlewares/authMiddleware');

router.get('/', verifyToken, getStaffSettings);

module.exports = router;