const express = require('express');

const router = express.Router();

const {
    razorpayWebhook
} = require('../controllers/paymentWebhookController');


// Razorpay Webhook
router.post(
    '/razorpay',
    express.raw({
        type: 'application/json'
    }),
    razorpayWebhook
);


module.exports = router;