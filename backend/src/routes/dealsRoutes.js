const express = require('express');
const router = express.Router();

const {
    getDeals,
    updateDealStage
} = require('../controllers/dealsController');

router.get('/', getDeals);
router.patch('/:id/stage', updateDealStage);

module.exports = router;