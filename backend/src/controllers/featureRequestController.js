const pool = require('../config/db');


// =====================================================
// CONSTANTS
// =====================================================

const ALLOWED_CATEGORIES = [
    'New Module',
    'Customization',
    'Add-on',
    'Integration'
];

const ALLOWED_PRIORITIES = [
    'High',
    'Medium',
    'Low'
];

const ALLOWED_STATUSES = [
    'Pending',
    'In Review',
    'Approved',
    'Rejected'
];


// =====================================================
// GENERATE REQUEST CODE
// Example: FRQ-7301
// =====================================================

const generateRequestCode = async () => {

    const result = await pool.query(`
        SELECT request_code
        FROM feature_requests
        ORDER BY id DESC
        LIMIT 1
    `);

    if (result.rows.length === 0) {
        return 'FRQ-7301';
    }

    const lastCode = result.rows[0].request_code;

    const match = lastCode.match(/FRQ-(\d+)/);

    if (!match) {
        return 'FRQ-7301';
    }

    const lastNumber = parseInt(match[1], 10);

    return `FRQ-${lastNumber + 1}`;
};


// =====================================================
// CREATE FEATURE REQUEST
// =====================================================

const createFeatureRequest = async (req, res) => {

    try {

        const { referral_id } = req.params;

        const {
            title,
            category,
            priority,
            customer_id,
            description,
            supporting_details
        } = req.body;


        // =================================================
        // REQUEST TITLE
        // =================================================

        if (!title || !title.trim()) {

            return res.status(400).json({
                success: false,
                message: 'Request title is required'
            });
        }


        if (title.trim().length < 5) {

            return res.status(400).json({
                success: false,
                message: 'Request title must be at least 5 characters'
            });
        }


        // =================================================
        // CATEGORY
        // =================================================

        if (!category) {

            return res.status(400).json({
                success: false,
                message: 'Category is required'
            });
        }


        if (!ALLOWED_CATEGORIES.includes(category)) {

            return res.status(400).json({
                success: false,
                message: 'Invalid category',
                allowed_categories: ALLOWED_CATEGORIES
            });
        }


        // =================================================
        // PRIORITY
        // =================================================

        if (!priority) {

            return res.status(400).json({
                success: false,
                message: 'Priority is required'
            });
        }


        if (!ALLOWED_PRIORITIES.includes(priority)) {

            return res.status(400).json({
                success: false,
                message: 'Invalid priority',
                allowed_priorities: ALLOWED_PRIORITIES
            });
        }


        // =================================================
        // CUSTOMER
        // =================================================

        if (!customer_id) {

            return res.status(400).json({
                success: false,
                message: 'Customer / use case is required'
            });
        }


        // =================================================
        // DESCRIPTION
        // =================================================

        if (!description || !description.trim()) {

            return res.status(400).json({
                success: false,
                message: 'Description is required'
            });
        }


        if (description.trim().length < 15) {

            return res.status(400).json({
                success: false,
                message: 'Description must be at least 15 characters'
            });
        }


        // =================================================
        // CHECK REFERRAL PROFILE
        // =================================================

        const referralResult = await pool.query(
            `
            SELECT
                id,
                referral_code,
                full_name,
                email
            FROM referral_profiles
            WHERE id = $1
            `,
            [referral_id]
        );


        if (referralResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Referral profile not found'
            });
        }


        // =================================================
        // CHECK CUSTOMER
        // =================================================

        // A Referral can only file requests for customers they referred.
        const customerResult = await pool.query(
            `
            SELECT
                id,
                customer_name
            FROM customers
            WHERE id = $1
              AND ($2::text IS NULL OR referral_code = $2)
            `,
            [
                customer_id,
                req.user?.role === 'Referral' ? referralResult.rows[0].referral_code : null
            ]
        );


        if (customerResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Referred customer not found'
            });
        }


        const customer = customerResult.rows[0];


        // =================================================
        // GENERATE REQUEST CODE
        // =================================================

        const requestCode =
            await generateRequestCode();


        // =================================================
        // INSERT
        // =================================================

        const result = await pool.query(
            `
            INSERT INTO feature_requests
            (
                request_code,
                referral_id,
                customer_id,
                customer_name,
                title,
                category,
                priority,
                description,
                supporting_details,
                status,
                submitted_at,
                created_at,
                updated_at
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
                $8,
                $9,
                'Pending',
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            )
            RETURNING *
            `,
            [
                requestCode,
                referral_id,
                customer.id,
                customer.customer_name,
                title.trim(),
                category,
                priority,
                description.trim(),
                supporting_details
                    ? supporting_details.trim()
                    : null
            ]
        );


        const request = result.rows[0];


        // =================================================
        // HISTORY
        // =================================================

        await pool.query(
            `
            INSERT INTO feature_request_history
            (
                feature_request_id,
                old_status,
                new_status,
                remarks
            )
            VALUES
            (
                $1,
                NULL,
                'Pending',
                'Feature request created'
            )
            `,
            [request.id]
        );


        // =================================================
        // RESPONSE
        // =================================================

        return res.status(201).json({

            success: true,

            message:
                'Feature request created successfully',

            data: {

                id: request.id,

                request_code:
                    request.request_code,

                title:
                    request.title,

                category:
                    request.category,

                customer_id:
                    request.customer_id,

                customer_name:
                    request.customer_name,

                priority:
                    request.priority,

                description:
                    request.description,

                supporting_details:
                    request.supporting_details,

                status:
                    request.status,

                submitted_at:
                    request.submitted_at

            }

        });

    } catch (error) {

        console.error(
            'Create Feature Request Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to create feature request',

            error:
                error.message

        });
    }
};


// =====================================================
// GET REFERRAL FEATURE REQUESTS
// =====================================================

const getReferralFeatureRequests = async (req, res) => {

    try {

        const { referral_id } = req.params;

        const {
            search,
            status,
            page = 1,
            limit = 20
        } = req.query;


        const pageNumber =
            Math.max(parseInt(page, 10) || 1, 1);

        const limitNumber =
            Math.min(
                Math.max(parseInt(limit, 10) || 20, 1),
                100
            );

        const offset =
            (pageNumber - 1) * limitNumber;


        const values = [
            referral_id
        ];

        let where = `
            WHERE referral_id = $1
        `;


        // =================================================
        // SEARCH
        // =================================================

        if (search && search.trim()) {

            values.push(`%${search.trim()}%`);

            where += `
                AND (
                    title ILIKE $${values.length}
                    OR request_code ILIKE $${values.length}
                    OR customer_name ILIKE $${values.length}
                )
            `;
        }


        // =================================================
        // STATUS FILTER
        // =================================================

        if (status && status.trim()) {

            if (!ALLOWED_STATUSES.includes(status)) {

                return res.status(400).json({
                    success: false,
                    message: 'Invalid status'
                });
            }

            values.push(status);

            where += `
                AND status = $${values.length}
            `;
        }


        // =================================================
        // COUNT
        // =================================================

        const countResult = await pool.query(
            `
            SELECT COUNT(*) AS total
            FROM feature_requests
            ${where}
            `,
            values
        );


        const total =
            parseInt(countResult.rows[0].total, 10);


        // =================================================
        // DATA
        // =================================================

        const dataValues = [
            ...values,
            limitNumber,
            offset
        ];


        const result = await pool.query(
            `
            SELECT
                id,
                request_code,
                referral_id,
                customer_id,
                customer_name,
                title,
                category,
                priority,
                description,
                supporting_details,
                status,
                submitted_at,
                reviewed_by,
                reviewed_by_name,
                reviewed_at,
                admin_remarks,
                created_at,
                updated_at
            FROM feature_requests
            ${where}
            ORDER BY submitted_at DESC
            LIMIT $${dataValues.length - 1}
            OFFSET $${dataValues.length}
            `,
            dataValues
        );


        return res.status(200).json({

            success: true,

            page: pageNumber,

            limit: limitNumber,

            total,

            total_pages:
                Math.ceil(total / limitNumber),

            count:
                result.rows.length,

            data:
                result.rows

        });

    } catch (error) {

        console.error(
            'Get Referral Feature Requests Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to get feature requests',

            error:
                error.message

        });
    }
};


// =====================================================
// GET FEATURE REQUEST BY ID
// =====================================================

const getFeatureRequestById = async (req, res) => {

    try {

        const { id } = req.params;


        const result = await pool.query(
            `
            SELECT
                id,
                request_code,
                referral_id,
                customer_id,
                customer_name,
                title,
                category,
                priority,
                description,
                supporting_details,
                status,
                submitted_at,
                reviewed_by,
                reviewed_by_name,
                reviewed_at,
                admin_remarks,
                created_at,
                updated_at
            FROM feature_requests
            WHERE id = $1
            `,
            [id]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Feature request not found'

            });
        }


        return res.status(200).json({

            success: true,

            data:
                result.rows[0]

        });

    } catch (error) {

        console.error(
            'Get Feature Request Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to get feature request',

            error:
                error.message

        });
    }
};


// =====================================================
// UPDATE FEATURE REQUEST
// Referral can edit request
// =====================================================

const updateFeatureRequest = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            title,
            category,
            priority,
            customer_id,
            description,
            supporting_details
        } = req.body;


        // =================================================
        // CHECK REQUEST
        // =================================================

        const existing = await pool.query(
            `
            SELECT *
            FROM feature_requests
            WHERE id = $1
            `,
            [id]
        );


        if (existing.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Feature request not found'

            });
        }


        // =================================================
        // TITLE
        // =================================================

        if (!title || title.trim().length < 5) {

            return res.status(400).json({

                success: false,

                message:
                    'Request title must be at least 5 characters'

            });
        }


        // =================================================
        // CATEGORY
        // =================================================

        if (!ALLOWED_CATEGORIES.includes(category)) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid category'

            });
        }


        // =================================================
        // PRIORITY
        // =================================================

        if (!ALLOWED_PRIORITIES.includes(priority)) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid priority'

            });
        }


        // =================================================
        // CUSTOMER
        // =================================================

        if (!customer_id) {

            return res.status(400).json({

                success: false,

                message:
                    'Customer / use case is required'

            });
        }


        // A Referral can only move the request to a customer they referred.
        const customerResult = await pool.query(
            `
            SELECT
                c.id,
                c.customer_name
            FROM customers c
            WHERE c.id = $1
              AND (
                    NOT $2::boolean
                    OR c.referral_code = (
                        SELECT referral_code FROM referral_profiles WHERE id = $3
                    )
              )
            `,
            [
                customer_id,
                req.user?.role === 'Referral',
                existing.rows[0].referral_id
            ]
        );


        if (customerResult.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Referred customer not found'

            });
        }


        // =================================================
        // DESCRIPTION
        // =================================================

        if (!description || description.trim().length < 15) {

            return res.status(400).json({

                success: false,

                message:
                    'Description must be at least 15 characters'

            });
        }


        // =================================================
        // UPDATE
        // =================================================

        const result = await pool.query(
            `
            UPDATE feature_requests
            SET
                customer_id = $1,
                customer_name = $2,
                title = $3,
                category = $4,
                priority = $5,
                description = $6,
                supporting_details = $7,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $8
            RETURNING *
            `,
            [
                customer_id,
                customerResult.rows[0].customer_name,
                title.trim(),
                category,
                priority,
                description.trim(),
                supporting_details
                    ? supporting_details.trim()
                    : null,
                id
            ]
        );


        return res.status(200).json({

            success: true,

            message:
                'Feature request updated successfully',

            data:
                result.rows[0]

        });

    } catch (error) {

        console.error(
            'Update Feature Request Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to update feature request',

            error:
                error.message

        });
    }
};


// =====================================================
// UPDATE STATUS
// ADMIN
// =====================================================

const updateFeatureRequestStatus = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            status,
            admin_remarks,
            reviewed_by,
            reviewed_by_name
        } = req.body;


        if (!ALLOWED_STATUSES.includes(status)) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid status',

                allowed_statuses:
                    ALLOWED_STATUSES

            });
        }


        // =================================================
        // GET EXISTING
        // =================================================

        const existing = await pool.query(
            `
            SELECT *
            FROM feature_requests
            WHERE id = $1
            `,
            [id]
        );


        if (existing.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Feature request not found'

            });
        }


        const oldStatus =
            existing.rows[0].status;


        // =================================================
        // UPDATE
        // =================================================

        const result = await pool.query(
            `
            UPDATE feature_requests
            SET
                status = $1,
                admin_remarks = $2,
                reviewed_by = $3,
                reviewed_by_name = $4,
                reviewed_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $5
            RETURNING *
            `,
            [
                status,
                admin_remarks || null,
                reviewed_by || null,
                reviewed_by_name || null,
                id
            ]
        );


        // =================================================
        // HISTORY
        // =================================================

        await pool.query(
            `
            INSERT INTO feature_request_history
            (
                feature_request_id,
                old_status,
                new_status,
                remarks,
                changed_by,
                changed_by_name
            )
            VALUES
            (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6
            )
            `,
            [
                id,
                oldStatus,
                status,
                admin_remarks || null,
                reviewed_by || null,
                reviewed_by_name || null
            ]
        );


        return res.status(200).json({

            success: true,

            message:
                'Feature request status updated',

            data:
                result.rows[0]

        });

    } catch (error) {

        console.error(
            'Update Feature Request Status Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to update feature request',

            error:
                error.message

        });
    }
};


// =====================================================
// GET HISTORY
// =====================================================

const getFeatureRequestHistory = async (req, res) => {

    try {

        const { id } = req.params;


        const result = await pool.query(
            `
            SELECT
                id,
                feature_request_id,
                old_status,
                new_status,
                remarks,
                changed_by,
                changed_by_name,
                created_at
            FROM feature_request_history
            WHERE feature_request_id = $1
            ORDER BY created_at ASC
            `,
            [id]
        );


        return res.status(200).json({

            success: true,

            count:
                result.rows.length,

            data:
                result.rows

        });

    } catch (error) {

        console.error(
            'Feature Request History Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to get request history',

            error:
                error.message

        });
    }
};


// =====================================================
// DASHBOARD SUMMARY
// Exact page cards
// =====================================================

const getReferralFeatureRequestSummary = async (req, res) => {

    try {

        const { referral_id } = req.params;


        const result = await pool.query(
            `
            SELECT
                COUNT(*) AS total_requests,

                COUNT(*) FILTER (
                    WHERE status = 'Pending'
                ) AS pending,

                COUNT(*) FILTER (
                    WHERE status = 'In Review'
                ) AS in_review,

                COUNT(*) FILTER (
                    WHERE status = 'Approved'
                ) AS approved

            FROM feature_requests
            WHERE referral_id = $1
            `,
            [referral_id]
        );


        const row = result.rows[0];


        return res.status(200).json({

            success: true,

            data: {

                total_requests:
                    Number(row.total_requests),

                pending:
                    Number(row.pending),

                in_review:
                    Number(row.in_review),

                approved:
                    Number(row.approved)

            }

        });

    } catch (error) {

        console.error(
            'Feature Request Summary Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to get feature request summary',

            error:
                error.message

        });
    }
};


// =====================================================
// EXPORT
// =====================================================

module.exports = {

    createFeatureRequest,

    getReferralFeatureRequests,

    getFeatureRequestById,

    updateFeatureRequest,

    updateFeatureRequestStatus,

    getFeatureRequestHistory,

    getReferralFeatureRequestSummary

};