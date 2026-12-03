const pool = require('../config/db');


// =====================================================
// GET REFERRAL DASHBOARD
// =====================================================

exports.getReferralDashboard = async (req, res) => {

    try {

        const referralId =
            req.params.referralId;


        // =================================================
        // CHECK REFERRAL PROFILE
        // =================================================

        const profileResult =
            await pool.query(
                `
                SELECT

                    rp.id,

                    rp.referral_code,

                    rp.referral_code_uses,

                    rp.active_customers,

                    rp.conversion_rate,

                    rp.plans_covered,

                    rp.full_name,

                    rp.email,

                    rp.mobile_number,

                    rp.address,

                    rp.profession,

                    rp.organisation,

                    rp.experience,

                    rp.territory,

                    rp.dealer_id,

                    rp.branch,

                    rp.commission_rate,

                    rp.account_status,

                    rp.joined_on,

                    rp.created_at,

                    rp.updated_at,

                    d.dealer_code,

                    d.company_name AS dealer_name

                FROM referral_profiles rp

                LEFT JOIN dealers d
                    ON d.id = rp.dealer_id

                WHERE rp.id = $1
                `,
                [
                    referralId
                ]
            );


        if (profileResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Referral profile not found'
            });

        }


        const profile =
            profileResult.rows[0];


        // =================================================
        // REFERRAL LINK
        // =================================================

        const referralCode =
            profile.referral_code;


        /*
            This is the frontend Profile page.

            Example:

            http://localhost:3000/profile

            Change FRONTEND_URL in .env if required.
        */

        const frontendUrl =
            process.env.FRONTEND_URL ||
            'http://localhost:3000';


        const profileUrl =
            `${frontendUrl}/profile`;


        // =================================================
        // CUSTOMERS REFERRED
        // =================================================

        const customersResult =
            await pool.query(
                `
                SELECT
                    COUNT(*) AS total_customers

                FROM customers

                WHERE referral_code = $1
                `,
                [
                    referralCode
                ]
            );


        const customersReferred =
            Number(
                customersResult.rows[0]
                    .total_customers
            );


        // =================================================
        // PENDING COMMISSION
        // =================================================

        const pendingCommissionResult =
            await pool.query(
                `
                SELECT
                    COALESCE(
                        SUM(commission_amount),
                        0
                    ) AS pending_commission

                FROM referral_commissions

                WHERE referrer_id = $1

                AND status = 'Pending'
                `,
                [
                    referralId
                ]
            );


        const pendingCommission =
            Number(
                pendingCommissionResult.rows[0]
                    .pending_commission
            );


        // =================================================
        // APPROVED COMMISSION
        // =================================================

        const approvedCommissionResult =
            await pool.query(
                `
                SELECT
                    COALESCE(
                        SUM(commission_amount),
                        0
                    ) AS approved_commission

                FROM referral_commissions

                WHERE referrer_id = $1

                AND status = 'Approved'
                `,
                [
                    referralId
                ]
            );


        const approvedCommission =
            Number(
                approvedCommissionResult.rows[0]
                    .approved_commission
            );


        // =================================================
        // PAID COMMISSION
        // =================================================

        const paidCommissionResult =
            await pool.query(
                `
                SELECT
                    COALESCE(
                        SUM(commission_amount),
                        0
                    ) AS paid_commission

                FROM referral_commissions

                WHERE referrer_id = $1

                AND status = 'Paid'
                `,
                [
                    referralId
                ]
            );


        const paidCommission =
            Number(
                paidCommissionResult.rows[0]
                    .paid_commission
            );


        // =================================================
        // CURRENT EARNINGS
        // Approved + Pending
        // =================================================

        const currentEarnings =
            pendingCommission +
            approvedCommission;


        // =================================================
        // OPEN FEATURE REQUESTS
        // =================================================

        let openFeatureRequests = 0;


        try {

            const featureResult =
                await pool.query(
                    `
                    SELECT
                        COUNT(*) AS total

                    FROM feature_requests fr

                    INNER JOIN customers c
                        ON c.id = fr.customer_id

                    WHERE c.referral_code = $1

                    AND LOWER(
                        COALESCE(fr.status, '')
                    ) IN (
                        'pending',
                        'in review',
                        'open'
                    )
                    `,
                    [
                        referralCode
                    ]
                );


            openFeatureRequests =
                Number(
                    featureResult.rows[0].total
                );

        } catch (featureError) {

            /*
                If feature_requests table/field is not
                available, dashboard should not crash.
            */

            console.error(
                'Feature request dashboard error:',
                featureError.message
            );

            openFeatureRequests = 0;
        }


        // =================================================
        // OPEN ADD-ON REQUESTS
        // =================================================

        const addonRequestResult =
            await pool.query(
                `
                SELECT

                    COUNT(*) AS total

                FROM customer_addon_requests car

                INNER JOIN customers c
                    ON c.id = car.customer_id

                WHERE c.referral_code = $1

                AND car.status IN (
                    'Pending',
                    'In Review'
                )
                `,
                [
                    referralCode
                ]
            );


        const openAddonRequests =
            Number(
                addonRequestResult.rows[0].total
            );


        // =================================================
        // EXPIRING PLANS
        //
        // Expiring within next 30 days
        // =================================================

        const expiringPlansResult =
            await pool.query(
                `
                SELECT

                    COUNT(*) AS total

                FROM licenses l

                INNER JOIN customers c
                    ON LOWER(
                        TRIM(l.customer_name)
                    )
                    =
                    LOWER(
                        TRIM(c.customer_name)
                    )

                WHERE c.referral_code = $1

                AND l.expiry_date >= CURRENT_DATE

                AND l.expiry_date <=
                    CURRENT_DATE + INTERVAL '30 days'
                `,
                [
                    referralCode
                ]
            );


        const expiringPlans =
            Number(
                expiringPlansResult.rows[0].total
            );


        // =================================================
        // BACKUP ALERTS
        //
        // Failed / delayed backups
        // =================================================

        const backupAlertsResult =
            await pool.query(
                `
                SELECT

                    COUNT(*) AS total

                FROM backup_logs

                WHERE LOWER(
                    COALESCE(status, '')
                ) IN (
                    'failed',
                    'delayed'
                )
                `
            );


        const backupAlerts =
            Number(
                backupAlertsResult.rows[0].total
            );


        // =================================================
        // RECENT REFERRAL ACTIVITY
        // =================================================

        const recentReferralResult =
            await pool.query(
                `
                SELECT

                    c.id,

                    c.customer_name,

                    COALESCE(
                        c.tariff_plan,
                        ''
                    ) AS plan,

                    c.created_at AS registered_at,

                    CASE
                        WHEN EXISTS
                        (
                            SELECT 1

                            FROM licenses l

                            WHERE LOWER(
                                TRIM(
                                    l.customer_name
                                )
                            )
                            =
                            LOWER(
                                TRIM(
                                    c.customer_name
                                )
                            )

                            AND l.status = 'Active'
                        )

                        THEN 'Active'

                        ELSE 'Inactive'

                    END AS license_status

                FROM customers c

                WHERE c.referral_code = $1

                ORDER BY c.created_at DESC

                LIMIT 5
                `,
                [
                    referralCode
                ]
            );


        const recentReferralActivity =
            recentReferralResult.rows.map(
                customer => ({
                    id: customer.id,

                    customer:
                        customer.customer_name,

                    plan:
                        customer.plan,

                    registered:
                        customer.registered_at,

                    license:
                        customer.license_status
                })
            );


        // =================================================
        // RECENT COMMISSION ACTIVITY
        // =================================================

        const recentCommissionResult =
            await pool.query(
                `
                SELECT

                    rc.id,

                    rc.reference,

                    rc.commission_reference,

                    rc.customer_id,

                    rc.customer_name,

                    rc.commission_amount,

                    rc.status,

                    rc.commission_date

                FROM referral_commissions rc

                WHERE rc.referrer_id = $1

                ORDER BY
                    rc.commission_date DESC,
                    rc.id DESC

                LIMIT 5
                `,
                [
                    referralId
                ]
            );


        const recentCommissionActivity =
            recentCommissionResult.rows.map(
                commission => ({

                    id:
                        commission.id,

                    reference:
                        commission.reference ||
                        commission.commission_reference ||
                        `REF-COM-${commission.id}`,

                    customer:
                        commission.customer_name,

                    amount:
                        Number(
                            commission.commission_amount
                        ),

                    status:
                        commission.status,

                    date:
                        commission.commission_date
                })
            );


        // =================================================
        // DASHBOARD RESPONSE
        // =================================================

        res.status(200).json({

            success: true,

            message:
                'Referral dashboard fetched successfully',

            referral: {

                id:
                    profile.id,

                fullName:
                    profile.full_name,

                referralCode:
                    profile.referral_code,

                email:
                    profile.email,

                commissionRate:
                    Number(
                        profile.commission_rate
                    ),

                accountStatus:
                    profile.account_status,

                profileUrl:
                    profileUrl,

                referralLink:
                    profileUrl

            },


            summary: {

                customersReferred:
                    customersReferred,

                pendingCommission:
                    pendingCommission,

                approvedCommission:
                    approvedCommission,

                paidCommission:
                    paidCommission,

                currentEarnings:
                    currentEarnings,

                openFeatureRequests:
                    openFeatureRequests,

                openAddonRequests:
                    openAddonRequests,

                expiringPlans:
                    expiringPlans,

                backupAlerts:
                    backupAlerts

            },


            quickAccess: {

                profileUrl:
                    profileUrl,

                bankDetailsUrl:
                    '/bank-details',

                commissionStatusUrl:
                    '/commission-status',

                featureRequestsUrl:
                    '/feature-requests',

                addonRequestsUrl:
                    '/customer-addon-requests',

                backupTariffUrl:
                    '/backup-tariff'

            },


            recentReferralActivity:
                recentReferralActivity,


            recentCommissionActivity:
                recentCommissionActivity

        });

    } catch (error) {

        console.error(
            'Referral dashboard error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to fetch referral dashboard',

            error:
                error.message

        });

    }

};


// =====================================================
// GET REFERRAL LINK
//
// Used when Referral Link button is clicked
// =====================================================

exports.getReferralLink = async (req, res) => {

    try {

        const referralId =
            req.params.referralId;


        const result =
            await pool.query(
                `
                SELECT
                    id,
                    referral_code,
                    full_name

                FROM referral_profiles

                WHERE id = $1
                `,
                [
                    referralId
                ]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Referral profile not found'

            });

        }


        const profile =
            result.rows[0];


        const frontendUrl =
            process.env.FRONTEND_URL ||
            'http://localhost:3000';


        res.status(200).json({

            success: true,

            referralId:
                profile.id,

            referralCode:
                profile.referral_code,

            fullName:
                profile.full_name,

            profileUrl:
                `${frontendUrl}/profile`

        });

    } catch (error) {

        console.error(
            'Referral link error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to get referral link',

            error:
                error.message

        });

    }

};