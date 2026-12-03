const express = require('express');
const router = express.Router();

const {
  getUsers,
  getBranches,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/userController');

router.get('/', getUsers);
router.get('/branches', getBranches);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;