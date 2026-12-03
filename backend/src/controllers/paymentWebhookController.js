const pool = require('../config/db');

const {
    verifyWebhookSignature
} = require('../services/paymentService');


// =====================================================
// RAZORPAY WEBHOOK
// =====================================================

const razorpayWebhook = async (req, res) => {

    try {

        // Razorpay signature
        const signature =
            req.headers['x-razorpay-signature'];


        // Signature இல்லையென்றால்
        if (!signature) {

            return res.status(400).json({
                success: false,
                message: 'Webhook signature missing'
            });

        }


        // Raw body
        const rawBody = req.body;


        // Signature verify
        const isValid =
            verifyWebhookSignature(
                rawBody,
                signature
            );


        if (!isValid) {

            return res.status(400).json({
                success: false,
                message: 'Invalid webhook signature'
            });

        }


        // Convert raw body to JSON
        const event =
            JSON.parse(
                rawBody.toString()
            );


        console.log(
            'Razorpay Webhook Event:',
            event.event
        );


        // =================================================
        // PAYMENT CAPTURED
        // =================================================

        if (
            event.event === 'payment.captured'
        ) {

            const payment =
                event.payload.payment.entity;


            const paymentId =
                payment.id;


            const orderId =
                payment.order_id;


            const amount =
                Number(
                    payment.amount || 0
                ) / 100;


            // Find order in our database
            const result =
                await pool.query(
                    `
                    SELECT *
                    FROM payment_orders
                    WHERE gateway_order_id = $1
                    `,
                    [orderId]
                );


            if (result.rows.length > 0) {

                const paymentOrder =
                    result.rows[0];


                // Update payment order
                await pool.query(
                    `
                    UPDATE payment_orders
                    SET
                        gateway_payment_id = $1,
                        status = 'PAID',
                        payment_method = $2,
                        paid_at = CURRENT_TIMESTAMP,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE gateway_order_id = $3
                    `,
                    [
                        paymentId,
                        payment.method || null,
                        orderId
                    ]
                );


                // =========================================
                // UPDATE INVOICE
                // =========================================

                if (paymentOrder.invoice_id) {

                    await pool.query(
                        `
                        UPDATE invoices
                        SET
                            payment_status = 'Paid',
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = $1
                        `,
                        [
                            paymentOrder.invoice_id
                        ]
                    );

                }

            }


            console.log(
                `Payment captured: ${paymentId}, Amount: ₹${amount}`
            );

        }


        // =================================================
        // PAYMENT FAILED
        // =================================================

        if (
            event.event === 'payment.failed'
        ) {

            const payment =
                event.payload.payment.entity;


            const orderId =
                payment.order_id;


            await pool.query(
                `
                UPDATE payment_orders
                SET
                    status = 'FAILED',
                    failure_reason = $1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE gateway_order_id = $2
                `,
                [
                    payment.error_description ||
                    'Payment failed',

                    orderId
                ]
            );


            console.log(
                `Payment failed: ${payment.id}`
            );

        }


        // Razorpay-க்கு success response
        return res.status(200).json({
            success: true,
            message: 'Webhook processed'
        });


    } catch (error) {

        console.error(
            'Razorpay Webhook Error:',
            error
        );


        return res.status(500).json({
            success: false,
            message: 'Webhook processing failed'
        });

    }

};


module.exports = {
    razorpayWebhook
};