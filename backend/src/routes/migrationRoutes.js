const express = require('express');

const router = express.Router();

const migrationController =
  require('../controllers/migrationController');


// Run migrations
router.post(
  '/run',
  migrationController.runMigrations
);


// Migration status
router.get(
  '/status',
  migrationController.getMigrationStatus
);


module.exports = router;