const pool = require('../config/db');

/*
    Calculate plan validity
*/
const getValidityStatus = (expiryDate) => {
    if (!expiryDate) {
        return 'Expired';
    }

    const today = new Date();

    const expiry = new Date(expiryDate);

    today.setHours(0, 0, 0, 0);
    expiry.setHours(0, 0, 0, 0);

    if (expiry < today) {
        return 'Expired';
    }

    const differenceInTime = expiry.getTime() - today.getTime();

    const differenceInDays =
        Math.ceil(differenceInTime / (1000 * 60 * 60 * 24));

    if (differenceInDays <= 30) {
        return 'Expiring Soon';
    }

    return 'Active';
};


/*
    GET BACKUP & TARIFF DASHBOARD
*/
const getBackupTariffDashboard = async (req, res) => {
    try {

        const {
            search = '',
            validity = 'All',
            backupStatus = 'All'
        } = req.query;

        // A Referral always sees only their own records.
        if (req.user?.role === 'Referral' && !req.portal?.referralId) {
            return res.status(403).json({ success: false, message: 'No referral profile is linked to this account' });
        }
        const referralId = req.user?.role === 'Referral' ? req.portal.referralId : req.query.referralId;


        /*
            Validate validity filter
        */
        const allowedValidity = [
            'All',
            'Active',
            'Expiring Soon',
            'Expired'
        ];

        if (!allowedValidity.includes(validity)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid validity filter',
                allowedValues: allowedValidity
            });
        }


        /*
            Validate backup status filter
        */
        const allowedBackupStatus = [
            'All',
            'Healthy',
            'Delayed',
            'Failed',
            'Not Configured'
        ];

        if (!allowedBackupStatus.includes(backupStatus)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid backup status filter',
                allowedValues: allowedBackupStatus
            });
        }


        let conditions = [];
        let values = [];
        let parameterIndex = 1;


        /*
            Referral filter
        */
        if (referralId) {
            conditions.push(`referral_id = $${parameterIndex}`);
            values.push(referralId);
            parameterIndex++;
        }


        /*
            Search customer / plan
        */
        if (search.trim() !== '') {

            conditions.push(`
                (
                    customer_name ILIKE $${parameterIndex}
                    OR plan_name ILIKE $${parameterIndex}
                )
            `);

            values.push(`%${search.trim()}%`);
            parameterIndex++;
        }


        /*
            Backup Status filter
        */
        if (backupStatus !== 'All') {

            conditions.push(
                `backup_status = $${parameterIndex}`
            );

            values.push(backupStatus);
            parameterIndex++;
        }


        /*
            Validity filter
        */
        if (validity === 'Active') {

            conditions.push(`
                expiry_date > CURRENT_DATE + INTERVAL '30 days'
            `);

        } else if (validity === 'Expiring Soon') {

            conditions.push(`
                expiry_date >= CURRENT_DATE
                AND expiry_date <= CURRENT_DATE + INTERVAL '30 days'
            `);

        } else if (validity === 'Expired') {

            conditions.push(`
                expiry_date < CURRENT_DATE
            `);
        }


        const whereClause =
            conditions.length > 0
                ? `WHERE ${conditions.join(' AND ')}`
                : '';


        /*
            Main customer tracking data
        */
        const trackingQuery = `
            SELECT
                id,
                referral_id,
                customer_id,
                customer_name,
                plan_name,
                expiry_date,
                backup_mode,
                last_backup_at,
                backup_status,
                created_at,
                updated_at,

                CASE
                    WHEN expiry_date < CURRENT_DATE
                        THEN 'Expired'

                    WHEN expiry_date <= CURRENT_DATE + INTERVAL '30 days'
                        THEN 'Expiring Soon'

                    ELSE 'Active'
                END AS validity

            FROM backup_tariff_tracking

            ${whereClause}

            ORDER BY expiry_date ASC
        `;


        const trackingResult =
            await pool.query(trackingQuery, values);


        /*
            Dashboard counts
        */
        let countConditions = [];
        let countValues = [];
        let countParameterIndex = 1;


        if (referralId) {

            countConditions.push(
                `referral_id = $${countParameterIndex}`
            );

            countValues.push(referralId);
            countParameterIndex++;
        }


        const countWhereClause =
            countConditions.length > 0
                ? `WHERE ${countConditions.join(' AND ')}`
                : '';


        const countQuery = `
            SELECT
                COUNT(*) AS tracked_customers,

                COUNT(*) FILTER (
                    WHERE expiry_date >= CURRENT_DATE
                    AND expiry_date <= CURRENT_DATE + INTERVAL '30 days'
                ) AS expiring_soon,

                COUNT(*) FILTER (
                    WHERE expiry_date < CURRENT_DATE
                ) AS expired_plans,

                COUNT(*) FILTER (
                    WHERE backup_status IN (
                        'Delayed',
                        'Failed',
                        'Not Configured'
                    )
                ) AS backup_alerts

            FROM backup_tariff_tracking

            ${countWhereClause}
        `;


        const countResult =
            await pool.query(
                countQuery,
                countValues
            );


        const summary = countResult.rows[0];


        /*
            Format response
        */
        const customers = trackingResult.rows.map(row => ({
            id: row.id,

            referral_id: row.referral_id,

            customer_id: row.customer_id,

            customer: row.customer_name,

            plan: row.plan_name,

            expiry: row.expiry_date,

            validity: row.validity,

            backup_mode: row.backup_mode,

            last_backup: row.last_backup_at,

            backup: row.backup_status
        }));


        return res.status(200).json({
            success: true,

            filters: {
                search,
                validity,
                backup_status: backupStatus
            },

            summary: {
                tracked_customers:
                    Number(summary.tracked_customers),

                expiring_soon:
                    Number(summary.expiring_soon),

                expired_plans:
                    Number(summary.expired_plans),

                backup_alerts:
                    Number(summary.backup_alerts)
            },

            count: customers.length,

            data: customers
        });


    } catch (error) {

        console.error(
            'Backup & Tariff Dashboard Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch backup and tariff tracking data',
            error: error.message
        });
    }
};


/*
    GET SINGLE CUSTOMER BACKUP DETAILS
*/
const getBackupTariffById = async (req, res) => {

    try {

        const { id } = req.params;

        const result = await pool.query(
            `
            SELECT
                id,
                referral_id,
                customer_id,
                customer_name,
                plan_name,
                expiry_date,
                backup_mode,
                last_backup_at,
                backup_status,
                created_at,
                updated_at,

                CASE
                    WHEN expiry_date < CURRENT_DATE
                        THEN 'Expired'

                    WHEN expiry_date <= CURRENT_DATE + INTERVAL '30 days'
                        THEN 'Expiring Soon'

                    ELSE 'Active'
                END AS validity

            FROM backup_tariff_tracking

            WHERE id = $1
            `,
            [id]
        );


        // A Referral may only open records of their own referrals.
        const notOwn =
            req.user?.role === 'Referral' &&
            String(result.rows[0]?.referral_id) !== String(req.portal?.referralId);

        if (result.rows.length === 0 || notOwn) {

            return res.status(404).json({
                success: false,
                message: 'Backup tracking record not found'
            });
        }


        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });


    } catch (error) {

        console.error(
            'Get Backup Tracking Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch backup tracking record',
            error: error.message
        });
    }
};


/*
    CREATE BACKUP TRACKING
*/
const createBackupTariff = async (req, res) => {

    try {

        const {
            referral_id,
            customer_id,
            customer_name,
            plan_name,
            expiry_date,
            backup_mode,
            last_backup_at,
            backup_status
        } = req.body;


        if (
            !customer_name ||
            !plan_name ||
            !expiry_date
        ) {

            return res.status(400).json({
                success: false,
                message:
                    'customer_name, plan_name and expiry_date are required'
            });
        }


        const allowedBackupModes = [
            'Automatic',
            'Manual',
            'Not Configured'
        ];

        const allowedBackupStatuses = [
            'Healthy',
            'Delayed',
            'Failed',
            'Not Configured'
        ];


        const finalBackupMode =
            backup_mode || 'Not Configured';

        const finalBackupStatus =
            backup_status || 'Not Configured';


        if (
            !allowedBackupModes.includes(
                finalBackupMode
            )
        ) {

            return res.status(400).json({
                success: false,
                message: 'Invalid backup_mode',
                allowedValues: allowedBackupModes
            });
        }


        if (
            !allowedBackupStatuses.includes(
                finalBackupStatus
            )
        ) {

            return res.status(400).json({
                success: false,
                message: 'Invalid backup_status',
                allowedValues: allowedBackupStatuses
            });
        }


        const result = await pool.query(
            `
            INSERT INTO backup_tariff_tracking
            (
                referral_id,
                customer_id,
                customer_name,
                plan_name,
                expiry_date,
                backup_mode,
                last_backup_at,
                backup_status
            )
            VALUES
            (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                $7,
                $8
            )
            RETURNING *
            `,
            [
                referral_id || null,
                customer_id || null,
                customer_name,
                plan_name,
                expiry_date,
                finalBackupMode,
                last_backup_at || null,
                finalBackupStatus
            ]
        );


        return res.status(201).json({
            success: true,
            message:
                'Backup tracking record created successfully',
            data: result.rows[0]
        });


    } catch (error) {

        console.error(
            'Create Backup Tracking Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message:
                'Failed to create backup tracking record',
            error: error.message
        });
    }
};


/*
    UPDATE BACKUP STATUS
*/
const updateBackupStatus = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            backup_mode,
            last_backup_at,
            backup_status
        } = req.body;


        const allowedBackupModes = [
            'Automatic',
            'Manual',
            'Not Configured'
        ];

        const allowedBackupStatuses = [
            'Healthy',
            'Delayed',
            'Failed',
            'Not Configured'
        ];


        if (
            backup_mode &&
            !allowedBackupModes.includes(
                backup_mode
            )
        ) {

            return res.status(400).json({
                success: false,
                message: 'Invalid backup_mode',
                allowedValues: allowedBackupModes
            });
        }


        if (
            backup_status &&
            !allowedBackupStatuses.includes(
                backup_status
            )
        ) {

            return res.status(400).json({
                success: false,
                message: 'Invalid backup_status',
                allowedValues: allowedBackupStatuses
            });
        }


        const result = await pool.query(
            `
            UPDATE backup_tariff_tracking

            SET
                backup_mode =
                    COALESCE($1, backup_mode),

                last_backup_at =
                    COALESCE($2, last_backup_at),

                backup_status =
                    COALESCE($3, backup_status),

                updated_at =
                    CURRENT_TIMESTAMP

            WHERE id = $4

            RETURNING *
            `,
            [
                backup_mode || null,
                last_backup_at || null,
                backup_status || null,
                id
            ]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message:
                    'Backup tracking record not found'
            });
        }


        return res.status(200).json({
            success: true,
            message:
                'Backup status updated successfully',
            data: result.rows[0]
        });


    } catch (error) {

        console.error(
            'Update Backup Status Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message:
                'Failed to update backup status',
            error: error.message
        });
    }
};


module.exports = {
    getBackupTariffDashboard,
    getBackupTariffById,
    createBackupTariff,
    updateBackupStatus
};