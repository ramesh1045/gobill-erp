const pool = require('../config/db');
// Limits every query to the customers the caller may see (see portalScope.js).
const { visibleCustomersSql } = require('../middlewares/portalScope');


// =====================================================
// GENERATE REQUEST CODE
// Example: ARQ-5501
// =====================================================

const generateRequestCode = async () => {
    try {
        const result = await pool.query(`
            SELECT request_code
            FROM customer_addon_requests
            WHERE request_code LIKE 'ARQ-%'
            ORDER BY id DESC
            LIMIT 1
        `);

        let nextNumber = 5501;

        if (result.rows.length > 0) {
            const lastCode = result.rows[0].request_code;

            const numberPart = parseInt(
                lastCode.replace('ARQ-', ''),
                10
            );

            if (!isNaN(numberPart)) {
                nextNumber = numberPart + 1;
            }
        }

        return `ARQ-${nextNumber}`;

    } catch (error) {
        console.error('Generate Request Code Error:', error);
        throw error;
    }
};


// =====================================================
// GET SUMMARY
// =====================================================

exports.getRequestSummary = async (req, res) => {

    try {

        const scope = await visibleCustomersSql(req, 'c', 1);

        const result = await pool.query(`
            SELECT
                COUNT(*) AS total_requests,

                COUNT(*) FILTER (
                    WHERE car.status = 'Pending'
                ) AS pending,

                COUNT(*) FILTER (
                    WHERE car.status = 'In Review'
                ) AS in_review,

                COUNT(*) FILTER (
                    WHERE car.status = 'Approved'
                ) AS approved

            FROM customer_addon_requests car
            JOIN customers c ON c.id = car.customer_id
            WHERE ${scope.sql}
        `, scope.value === undefined ? [] : [scope.value]);

        const summary = result.rows[0];

        return res.status(200).json({
            success: true,
            data: {
                totalRequests: Number(summary.total_requests),
                pending: Number(summary.pending),
                inReview: Number(summary.in_review),
                approved: Number(summary.approved)
            }
        });

    } catch (error) {

        console.error(
            'Get Customer Add-on Request Summary Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to get request summary',
            error: error.message
        });
    }
};


// =====================================================
// GET CUSTOMERS FOR DROPDOWN
// Page:
// Customer -> Select customer
// =====================================================

exports.getCustomersForRequest = async (req, res) => {

    try {

        const scope = await visibleCustomersSql(req, 'c', 1);

        const result = await pool.query(`
            SELECT
                c.id,
                c.customer_name,
                c.business_name,
                c.tariff_plan
            FROM customers c
            WHERE c.account_status = 'Active'
              AND ${scope.sql}
            ORDER BY c.customer_name ASC
        `, scope.value === undefined ? [] : [scope.value]);

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {

        console.error(
            'Get Customers For Add-on Request Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to get customers',
            error: error.message
        });
    }
};


// =====================================================
// GET ACTIVE ADD-ONS FOR DROPDOWN
// Page:
// Add-on -> Select add-on
// =====================================================

exports.getAddonsForRequest = async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                id,
                addon_name,
                addon_code,
                description,
                price,
                version,
                status
            FROM addons
            WHERE status = 'Active'
            ORDER BY addon_name ASC
        `);

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {

        console.error(
            'Get Add-ons For Request Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to get add-ons',
            error: error.message
        });
    }
};


// =====================================================
// CREATE CUSTOMER ADD-ON REQUEST
//
// PAGE INPUTS EXACTLY:
// Customer
// Add-on
// Notes (optional)
// =====================================================

exports.createCustomerAddonRequest = async (req, res) => {

    try {

        const {
            customer_id,
            addon_id,
            notes
        } = req.body;


        // ---------------------------------------------
        // CUSTOMER REQUIRED
        // ---------------------------------------------

        if (!customer_id) {

            return res.status(400).json({
                success: false,
                message: 'Customer is required'
            });
        }


        // ---------------------------------------------
        // ADD-ON REQUIRED
        // ---------------------------------------------

        if (!addon_id) {

            return res.status(400).json({
                success: false,
                message: 'Add-on is required'
            });
        }


        // ---------------------------------------------
        // CHECK CUSTOMER
        // ---------------------------------------------

        // Only for a customer the caller may see.
        const scope = await visibleCustomersSql(req, 'c', 2);

        const customerResult = await pool.query(`
            SELECT
                c.id,
                c.customer_name,
                c.business_name,
                c.tariff_plan
            FROM customers c
            WHERE c.id = $1::integer
              AND ${scope.sql}
        `, [
            Number(customer_id),
            ...(scope.value === undefined ? [] : [scope.value])
        ]);


        if (customerResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }


        // ---------------------------------------------
        // CHECK ADD-ON
        // ---------------------------------------------

        const addonResult = await pool.query(`
            SELECT
                id,
                addon_name,
                addon_code,
                price,
                version,
                status
            FROM addons
            WHERE id = $1::integer
        `, [
            Number(addon_id)
        ]);


        if (addonResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Add-on not found'
            });
        }


        const addon = addonResult.rows[0];


        // ---------------------------------------------
        // ACTIVE ADD-ON CHECK
        // ---------------------------------------------

        if (addon.status !== 'Active') {

            return res.status(400).json({
                success: false,
                message: 'Selected add-on is not active'
            });
        }


        // ---------------------------------------------
        // CHECK DUPLICATE ACTIVE REQUEST
        // Pending / In Review
        // ---------------------------------------------

        const existingRequest = await pool.query(`
            SELECT
                id,
                request_code,
                status
            FROM customer_addon_requests
            WHERE customer_id = $1::integer
            AND addon_id = $2::integer
            AND status IN ('Pending', 'In Review')
            LIMIT 1
        `, [
            Number(customer_id),
            Number(addon_id)
        ]);


        if (existingRequest.rows.length > 0) {

            return res.status(409).json({
                success: false,
                message:
                    'A request for this add-on already exists for this customer',
                data: existingRequest.rows[0]
            });
        }


        // ---------------------------------------------
        // GENERATE REQUEST CODE
        // ---------------------------------------------

        const requestCode =
            await generateRequestCode();


        // ---------------------------------------------
        // CREATE REQUEST
        // ---------------------------------------------

        const result = await pool.query(`
            INSERT INTO customer_addon_requests
            (
                request_code,
                customer_id,
                addon_id,
                notes,
                status,
                requested_at,
                created_at,
                updated_at
            )
            VALUES
            (
                $1,
                $2::integer,
                $3::integer,
                $4,
                'Pending',
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            )
            RETURNING *
        `, [
            requestCode,
            Number(customer_id),
            Number(addon_id),
            notes ? notes.trim() : null
        ]);


        const request = result.rows[0];


        // ---------------------------------------------
        // RESPONSE
        // ---------------------------------------------

        return res.status(201).json({
            success: true,
            message:
                'Customer add-on request submitted successfully',
            data: {
                id: request.id,
                requestCode: request.request_code,
                customerId: request.customer_id,
                addonId: request.addon_id,
                notes: request.notes,
                status: request.status,
                requestedAt: request.requested_at
            }
        });

    } catch (error) {

        console.error(
            'Create Customer Add-on Request Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to create add-on request',
            error: error.message
        });
    }
};


// =====================================================
// GET ALL CUSTOMER ADD-ON REQUESTS
//
// Page:
// Search
// All status
// Request
// Customer
// Add-on
// Plan
// Requested
// Status
// =====================================================

exports.getAllCustomerAddonRequests = async (req, res) => {

    try {

        const {
            search,
            status
        } = req.query;


        const values = [];

        const whereConditions = [];


        // Only requests for customers the caller may see.
        const scope = await visibleCustomersSql(req, 'c', 1);
        if (scope.value !== undefined) values.push(scope.value);
        whereConditions.push(scope.sql);


        // ---------------------------------------------
        // SEARCH
        // ---------------------------------------------

        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            const searchParameter = `$${values.length}`;

            whereConditions.push(`
                (
                    car.request_code ILIKE ${searchParameter}
                    OR c.customer_name ILIKE ${searchParameter}
                    OR c.business_name ILIKE ${searchParameter}
                    OR a.addon_name ILIKE ${searchParameter}
                    OR a.addon_code ILIKE ${searchParameter}
                )
            `);
        }


        // ---------------------------------------------
        // STATUS FILTER
        // ---------------------------------------------

        if (
            status &&
            status !== 'All' &&
            status.trim() !== ''
        ) {

            values.push(status.trim());

            whereConditions.push(
                `car.status = $${values.length}`
            );
        }


        // ---------------------------------------------
        // WHERE
        // ---------------------------------------------

        let whereClause = '';

        if (whereConditions.length > 0) {

            whereClause =
                `WHERE ${whereConditions.join(' AND ')}`;
        }


        // ---------------------------------------------
        // QUERY
        // ---------------------------------------------

        const result = await pool.query(`
            SELECT

                car.id,

                car.request_code,

                car.customer_id,

                c.customer_name,

                c.business_name,

                c.tariff_plan AS plan,

                car.addon_id,

                a.addon_name,

                a.addon_code,

                car.notes,

                car.status,

                car.requested_at,

                car.reviewed_at,

                car.created_at,

                car.updated_at

            FROM customer_addon_requests car

            INNER JOIN customers c
                ON c.id = car.customer_id

            INNER JOIN addons a
                ON a.id = car.addon_id

            ${whereClause}

            ORDER BY car.requested_at DESC
        `, values);


        return res.status(200).json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {

        console.error(
            'Get Customer Add-on Requests Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to get add-on requests',
            error: error.message
        });
    }
};


// =====================================================
// GET CUSTOMER ADD-ON REQUEST BY ID
// Page -> View
// =====================================================

exports.getCustomerAddonRequestById = async (req, res) => {

    try {

        const {
            id
        } = req.params;


        const requestId = Number(id);


        if (!Number.isInteger(requestId)) {

            return res.status(400).json({
                success: false,
                message: 'Invalid request ID'
            });
        }


        // Only for a customer the caller may see.
        const scope = await visibleCustomersSql(req, 'c', 2);

        const result = await pool.query(`
            SELECT

                car.id,

                car.request_code,

                car.customer_id,

                c.customer_name,

                c.business_name,

                c.contact_number,

                c.email,

                c.tariff_plan AS plan,

                car.addon_id,

                a.addon_name,

                a.addon_code,

                a.description AS addon_description,

                a.price AS addon_price,

                a.version AS addon_version,

                car.notes,

                car.status,

                car.requested_at,

                car.reviewed_at,

                car.created_at,

                car.updated_at

            FROM customer_addon_requests car

            INNER JOIN customers c
                ON c.id = car.customer_id

            INNER JOIN addons a
                ON a.id = car.addon_id

            WHERE car.id = $1::integer
              AND ${scope.sql}
        `, [
            requestId,
            ...(scope.value === undefined ? [] : [scope.value])
        ]);


        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Customer add-on request not found'
            });
        }


        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {

        console.error(
            'Get Customer Add-on Request Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to get add-on request',
            error: error.message
        });
    }
};


// =====================================================
// UPDATE REQUEST STATUS
//
// Page statuses:
// Pending
// In Review
// Approved
// Rejected
// =====================================================

exports.updateCustomerAddonRequestStatus = async (req, res) => {

    try {

        const {
            id
        } = req.params;


        const {
            status
        } = req.body;


        // ---------------------------------------------
        // CONVERT ID
        // ---------------------------------------------

        const requestId = Number(id);


        if (!Number.isInteger(requestId)) {

            return res.status(400).json({
                success: false,
                message: 'Invalid request ID'
            });
        }


        // ---------------------------------------------
        // ALLOWED STATUS
        // ---------------------------------------------

        const allowedStatuses = [
            'Pending',
            'In Review',
            'Approved',
            'Rejected'
        ];


        if (!allowedStatuses.includes(status)) {

            return res.status(400).json({
                success: false,
                message:
                    'Status must be Pending, In Review, Approved or Rejected'
            });
        }


        // ---------------------------------------------
        // CHECK REQUEST
        // ---------------------------------------------

        const existing = await pool.query(`
            SELECT
                id,
                request_code,
                status
            FROM customer_addon_requests
            WHERE id = $1::integer
        `, [
            requestId
        ]);


        if (existing.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: 'Customer add-on request not found'
            });
        }


        // ---------------------------------------------
        // UPDATE
        //
        // IMPORTANT:
        // Explicitly cast parameters so PostgreSQL
        // cannot infer different types.
        // ---------------------------------------------

        const result = await pool.query(`
            UPDATE customer_addon_requests

            SET
                status = $1::varchar,

                reviewed_at =
                    CASE
                        WHEN $1::varchar IN ('Approved', 'Rejected')
                        THEN CURRENT_TIMESTAMP
                        ELSE reviewed_at
                    END,

                updated_at = CURRENT_TIMESTAMP

            WHERE id = $2::integer

            RETURNING *
        `, [
            status,
            requestId
        ]);


        // ---------------------------------------------
        // RESPONSE
        // ---------------------------------------------

        return res.status(200).json({
            success: true,
            message:
                'Customer add-on request status updated successfully',
            data: result.rows[0]
        });

    } catch (error) {

        console.error(
            'Update Customer Add-on Request Status Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to update request status',
            error: error.message
        });
    }
};