const express = require('express');
const router = express.Router();

const {
  createStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deleteStaff,
  toggleStaffStatus,
  markAttendance,
  getAttendance,
  updatePerformance
} = require('../controllers/staffController');

const verifyToken = require('../middlewares/authMiddleware');
const authorizeRoles = require('../middlewares/roleMiddleware');

router.post('/', verifyToken, authorizeRoles('Admin'), createStaff);
router.get('/', verifyToken, authorizeRoles('Admin'), getAllStaff);
router.get('/:id', verifyToken, authorizeRoles('Admin'), getStaffById);
router.put('/:id', verifyToken, authorizeRoles('Admin'), updateStaff);
router.delete('/:id', verifyToken, authorizeRoles('Admin'), deleteStaff);
router.patch('/:id/status', verifyToken, authorizeRoles('Admin'), toggleStaffStatus);
router.post('/attendance', verifyToken, authorizeRoles('Admin'), markAttendance);
router.get('/:id/attendance', verifyToken, authorizeRoles('Admin'), getAttendance);
router.patch('/:id/performance', verifyToken, authorizeRoles('Admin'), updatePerformance);

module.exports = router;