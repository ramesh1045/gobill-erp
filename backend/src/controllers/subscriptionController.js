const pool = require('../config/db');


/*
==================================================
GET SUBSCRIPTION PAGE
==================================================
*/
const getSubscriptionPage = async (req, res) => {
    try {

        const customerId =
            req.user?.id || req.query.customer_id;

        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: 'Customer ID is required'
            });
        }


        const subscriptionResult = await pool.query(
            `
            SELECT
                cs.id,
                cs.customer_id,

                cs.plan_name,
                cs.plan_type,
                cs.billing_cycle,

                cs.subscription_id,

                cs.started_on,
                cs.expires_on,

                cs.amount,

                CASE
                    WHEN cs.expires_on < CURRENT_DATE
                        THEN 0
                    ELSE
                        GREATEST(
                            0,
                            cs.expires_on - CURRENT_DATE
                        )
                END AS remaining_days,

                cs.renewal_status,
                cs.auto_renew,

                cs.active_addons,

                cs.subscription_period_used,

                CASE
                    WHEN cs.expires_on < CURRENT_DATE
                        THEN 'Expired'

                    WHEN cs.expires_on <= CURRENT_DATE + INTERVAL '30 days'
                        THEN 'Expiring Soon'

                    ELSE 'Active'
                END AS status

            FROM customer_subscriptions cs

            WHERE cs.customer_id = $1

            ORDER BY cs.id DESC

            LIMIT 1
            `,
            [customerId]
        );


        if (subscriptionResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Subscription not found'
            });
        }


        const subscription =
            subscriptionResult.rows[0];


        const planResult = await pool.query(
            `
            SELECT
                id,
                plan_name,
                plan_type,
                billing_cycle,
                price,
                validity_days,
                description,
                seats_allowed,
                devices_allowed,
                grace_period_days,
                renewal_reminder_days,
                included_modules

            FROM subscription_plans

            WHERE id = (
                SELECT plan_id
                FROM customer_subscriptions
                WHERE id = $1
            )
            `,
            [subscription.id]
        );


        const plan =
            planResult.rows[0] || null;


        const invoiceResult = await pool.query(
            `
            SELECT
                id,
                invoice_number,
                description,
                invoice_date,
                grand_total,
                payment_status

            FROM invoices

            WHERE customer_id = $1

            ORDER BY invoice_date DESC
            `,
            [customerId]
        );


        return res.status(200).json({
            success: true,

            subscription: subscription,

            plan: plan,

            invoice_history:
                invoiceResult.rows
        });


    } catch (error) {

        console.error(
            'Get Subscription Page Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch subscription page',
            error: error.message
        });
    }
};


/*
==================================================
REQUEST RENEWAL
==================================================
*/
const requestRenewal = async (req, res) => {

    try {

        const {
            subscription_id,
            message
        } = req.body;


        if (!subscription_id) {

            return res.status(400).json({
                success: false,
                message: 'subscription_id is required'
            });
        }


        const subscriptionResult =
            await pool.query(
                `
                SELECT
                    id,
                    expires_on
                FROM customer_subscriptions
                WHERE id = $1
                `,
                [subscription_id]
            );


        if (subscriptionResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Subscription not found'
            });
        }


        const result = await pool.query(
            `
            INSERT INTO subscription_renewal_requests
            (
                subscription_id,
                message
            )
            VALUES
            (
                $1,
                $2
            )
            RETURNING *
            `,
            [
                subscription_id,
                message || null
            ]
        );


        return res.status(201).json({
            success: true,
            message: 'Renewal request sent successfully',
            data: result.rows[0]
        });


    } catch (error) {

        console.error(
            'Request Renewal Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to send renewal request',
            error: error.message
        });
    }
};


/*
==================================================
GET CURRENT SUBSCRIPTION
==================================================
*/
const getCurrentSubscription = async (req, res) => {

    try {

        const customerId =
            req.user?.id || req.query.customer_id;


        const result = await pool.query(
            `
            SELECT
                cs.id,
                cs.plan_name,
                cs.plan_type,
                cs.billing_cycle,
                cs.subscription_id,
                cs.started_on,
                cs.expires_on,

                CASE
                    WHEN cs.expires_on < CURRENT_DATE
                        THEN 0
                    ELSE
                        GREATEST(
                            0,
                            cs.expires_on - CURRENT_DATE
                        )
                END AS remaining_days,

                cs.renewal_status,
                cs.amount,
                cs.subscription_period_used

            FROM customer_subscriptions cs

            WHERE cs.customer_id = $1

            ORDER BY cs.id DESC

            LIMIT 1
            `,
            [customerId]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Current subscription not found'
            });
        }


        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });


    } catch (error) {

        console.error(
            'Current Subscription Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch current subscription',
            error: error.message
        });
    }
};


/*
==================================================
GET PLAN FEATURES & LIMITS
==================================================
*/
const getPlanFeatures = async (req, res) => {

    try {

        const customerId =
            req.user?.id || req.query.customer_id;


        const result = await pool.query(
            `
            SELECT
                sp.plan_name,
                sp.description,

                sp.included_modules,

                sp.seats_allowed,
                sp.devices_allowed,

                sp.validity_days,
                sp.grace_period_days,
                sp.renewal_reminder_days

            FROM subscription_plans sp

            INNER JOIN customer_subscriptions cs
                ON cs.plan_id = sp.id

            WHERE cs.customer_id = $1

            ORDER BY cs.id DESC

            LIMIT 1
            `,
            [customerId]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Plan features not found'
            });
        }


        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });


    } catch (error) {

        console.error(
            'Plan Features Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch plan features',
            error: error.message
        });
    }
};


/*
==================================================
GET AVAILABLE PLANS
==================================================
*/
const getAvailablePlans = async (req, res) => {

    try {

        const customerId =
            req.user?.id || req.query.customer_id;


        const currentResult = await pool.query(
            `
            SELECT plan_id
            FROM customer_subscriptions
            WHERE customer_id = $1
            ORDER BY id DESC
            LIMIT 1
            `,
            [customerId]
        );


        const currentPlanId =
            currentResult.rows.length > 0
                ? currentResult.rows[0].plan_id
                : null;


        const result = await pool.query(
            `
            SELECT
                id,
                plan_name,
                plan_type,
                billing_cycle,
                price,
                validity_days,
                description,
                included_modules,

                CASE
                    WHEN id = $1
                        THEN true
                    ELSE false
                END AS current_plan

            FROM subscription_plans

            WHERE is_active = true

            ORDER BY id
            `,
            [currentPlanId]
        );


        return res.status(200).json({
            success: true,
            data: result.rows
        });


    } catch (error) {

        console.error(
            'Available Plans Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch available plans',
            error: error.message
        });
    }
};


/*
==================================================
REQUEST PLAN
==================================================
*/
const requestPlan = async (req, res) => {

    try {

        const customerId =
            req.user?.id;

        const {
            plan_id,
            message
        } = req.body;


        if (!plan_id) {

            return res.status(400).json({
                success: false,
                message: 'plan_id is required'
            });
        }


        const planResult =
            await pool.query(
                `
                SELECT id, plan_name
                FROM subscription_plans
                WHERE id = $1
                AND is_active = true
                `,
                [plan_id]
            );


        if (planResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Plan not found'
            });
        }


        const result = await pool.query(
            `
            INSERT INTO subscription_plan_requests
            (
                customer_id,
                plan_id,
                message
            )
            VALUES
            (
                $1,
                $2,
                $3
            )
            RETURNING *
            `,
            [
                customerId,
                plan_id,
                message || null
            ]
        );


        return res.status(201).json({
            success: true,
            message: 'Plan request sent successfully',
            data: result.rows[0]
        });


    } catch (error) {

        console.error(
            'Request Plan Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to request plan',
            error: error.message
        });
    }
};


/*
==================================================
GET INVOICE HISTORY
==================================================
*/
const getInvoiceHistory = async (req, res) => {

    try {

        const customerId =
            req.user?.id || req.query.customer_id;


        const result = await pool.query(
            `
            SELECT
                id,
                invoice_number,
                description,
                invoice_date,
                grand_total,
                payment_status

            FROM invoices

            WHERE customer_id = $1

            ORDER BY invoice_date DESC
            `,
            [customerId]
        );


        return res.status(200).json({
            success: true,
            data: result.rows
        });


    } catch (error) {

        console.error(
            'Invoice History Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch invoice history',
            error: error.message
        });
    }
};


module.exports = {
    getSubscriptionPage,
    requestRenewal,
    getCurrentSubscription,
    getPlanFeatures,
    getAvailablePlans,
    requestPlan,
    getInvoiceHistory
};