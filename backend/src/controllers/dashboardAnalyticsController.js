const pool = require('../config/db');

exports.getDashboardAnalytics = async (req, res) => {

    try {

        const revenueResult = await pool.query(`
            SELECT
                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_revenue
            FROM invoices
        `);

        const usersResult = await pool.query(`
            SELECT
                COUNT(*) AS active_users
            FROM users
            WHERE is_active = true
        `);


        const licensesResult = await pool.query(`
            SELECT
                COUNT(*) AS active_licenses
            FROM licenses
            WHERE status = 'Active'
        `);

        const dealersResult = await pool.query(`
            SELECT

                id,

                dealer_code,

                company_name,

                owner_name,

                email,

                phone,

                COALESCE(
                    commission_rate,
                    0
                ) AS commission_rate

            FROM dealers

            WHERE is_active = true

            ORDER BY
                commission_rate DESC

            LIMIT 5
        `);

        const referralsResult = await pool.query(`
            SELECT

                id,

                referral_code,

                full_name,

                email,

                phone,

                COALESCE(
                    total_commission,
                    0
                ) AS total_commission,

                COALESCE(
                    paid_commission,
                    0
                ) AS paid_commission,

                COALESCE(
                    pending_commission,
                    0
                ) AS pending_commission,

                COALESCE(
                    approved_commission,
                    0
                ) AS approved_commission,

                payout_status

            FROM referrals

            WHERE is_active = true

            ORDER BY
                total_commission DESC

            LIMIT 5
        `);


        res.status(200).json({

            message:
                'Dashboard analytics fetched successfully',

            data: {

                total_revenue:
                    revenueResult.rows[0].total_revenue,

                active_users:
                    usersResult.rows[0].active_users,

                active_licenses:
                    licensesResult.rows[0].active_licenses,

                top_dealers:
                    dealersResult.rows,

                top_referrals:
                    referralsResult.rows

            }

        });

    } catch (error) {

        console.error(
            'Dashboard analytics error:',
            error
        );

        res.status(500).json({

            message:
                'Failed to fetch dashboard analytics',

            error:
                error.message

        });

    }

};