const Razorpay = require('razorpay');
const crypto = require('crypto');

// Created on first use so the API can start even when Razorpay keys are not
// configured (e.g. on a developer machine).
let razorpay = null;

const getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        const error = new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
        error.status = 503;
        throw error;
    }

    if (!razorpay) {
        razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET
        });
    }

    return razorpay;
};

const createOrder = async ({
    amount,
    currency = 'INR',
    receipt,
    notes = {}
}) => {

    const options = {
        amount: Math.round(Number(amount) * 100),
        currency,
        receipt,
        notes
    };

    const order = await getRazorpay().orders.create(options);

    return order;
};

// Constant-time comparison so the signature can't be guessed byte by byte.
const safeEqual = (expected, received) => {
    const a = Buffer.from(String(expected || ''));
    const b = Buffer.from(String(received || ''));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const verifyPaymentSignature = ({
    orderId,
    paymentId,
    signature
}) => {

    const generatedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

    return safeEqual(generatedSignature, signature);
};

const verifyWebhookSignature = (rawBody, signature) => {

    const generatedSignature = crypto
        .createHmac(
            'sha256',
            process.env.RAZORPAY_WEBHOOK_SECRET
        )
        .update(rawBody)
        .digest('hex');

    return safeEqual(generatedSignature, signature);
};

module.exports = {
    createOrder,
    verifyPaymentSignature,
    verifyWebhookSignature
};