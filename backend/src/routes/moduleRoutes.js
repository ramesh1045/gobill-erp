const express = require('express');

const router = express.Router();

const moduleController =
  require('../controllers/moduleController');

router.get(
  '/',
  moduleController.getModules
);

router.patch(
  '/:module_code/enable',
  moduleController.enableModule
);

router.patch(
  '/:module_code/disable',
  moduleController.disableModule
);


module.exports = router;