const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/authMiddleware');
const controller = require('../controllers/userProfileController');

router.get('/', verifyToken, controller.getProfile);
router.put('/', verifyToken, controller.updateProfile);

module.exports = router;