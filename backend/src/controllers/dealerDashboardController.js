const pool = require('../config/db');
const auditLogsController = require('./auditLogsController');


// ======================================================
// HELPER
// ======================================================

function toNumber(value) {
    return Number(value || 0);
}


// ======================================================
// GET DEALER
// ======================================================

async function getDealerById(dealerId) {

    const result = await pool.query(
        `
        SELECT
            id,
            dealer_code,
            company_name,
            owner_name,
            email,
            phone,
            gst_number,
            address,
            bank_name,
            account_number,
            ifsc_code,
            upi_id,
            commission_rate,
            credit_limit,
            credit_utilized,
            branch_name,
            kyc_status,
            monthly_target,
            is_active,
            created_at
        FROM dealers
        WHERE id = $1
        `,
        [dealerId]
    );

    return result.rows[0];
}


// ======================================================
// DEALER PROFILE
// ======================================================

exports.getDealerProfile = async (req, res) => {

    try {

        const dealerId = req.params.dealerId;

        const dealer = await getDealerById(dealerId);

        if (!dealer) {

            return res.status(404).json({
                success: false,
                message: 'Dealer not found'
            });
        }


        res.json({

            success: true,

            message:
                'Dealer profile fetched successfully',

            dealer

        });

    } catch (error) {

        console.error(
            'Dealer profile error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer profile',

            error: error.message

        });
    }
};


// ======================================================
// DEALER DASHBOARD
// ======================================================

exports.getDealerDashboard = async (req, res) => {

    try {

        const dealerId = req.params.dealerId;


        // ------------------------------------------------
        // DEALER
        // ------------------------------------------------

        const dealer = await getDealerById(
            dealerId
        );


        if (!dealer) {

            return res.status(404).json({

                success: false,

                message:
                    'Dealer not found'

            });
        }


        // ------------------------------------------------
        // CUSTOMERS
        // ------------------------------------------------

        const customersResult =
            await pool.query(
                `
                SELECT
                    COUNT(*)::INTEGER
                    AS total_customers,

                    COUNT(*) FILTER (
                        WHERE account_status = 'Active'
                    )::INTEGER
                    AS active_customers

                FROM customers

                WHERE dealer_id = $1
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // LICENSES
        // ------------------------------------------------

        const licensesResult =
            await pool.query(
                `
                SELECT
                    COUNT(*)::INTEGER
                    AS active_licenses

                FROM customers

                WHERE dealer_id = $1

                AND license_status = 'Active'
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // COMMISSION
        // ------------------------------------------------

        const commissionResult =
            await pool.query(
                `
                SELECT

                    COALESCE(
                        SUM(net_commission),
                        0
                    ) AS total_commission,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN status = 'Pending'
                                THEN net_commission
                                ELSE 0
                            END
                        ),
                        0
                    ) AS pending_commission,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN status = 'Paid'
                                THEN net_commission
                                ELSE 0
                            END
                        ),
                        0
                    ) AS paid_commission

                FROM dealer_commissions

                WHERE dealer_id = $1
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // PAYOUT
        // Use payout table
        // ------------------------------------------------

        const payoutResult =
            await pool.query(
                `
                SELECT

                    COALESCE(
                        SUM(
                            CASE
                                WHEN payout_status = 'Pending'
                                THEN amount
                                ELSE 0
                            END
                        ),
                        0
                    ) AS pending_payout,

                    COALESCE(
                        (
                            SELECT amount
                            FROM payouts
                            WHERE dealer_id = $1
                            AND payout_status = 'Paid'
                            ORDER BY
                                paid_at DESC NULLS LAST,
                                created_at DESC
                            LIMIT 1
                        ),
                        0
                    ) AS last_payout

                FROM payouts

                WHERE dealer_id = $1
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // TODAY SALES
        // ------------------------------------------------

        const todaySalesResult =
            await pool.query(
                `
                SELECT
                    COALESCE(
                        SUM(i.grand_total),
                        0
                    ) AS todays_sales

                FROM invoices i

                INNER JOIN customers c
                    ON c.id = i.customer_id

                WHERE c.dealer_id = $1

                AND DATE(i.invoice_date)
                    = CURRENT_DATE
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // MONTHLY SALES
        // ------------------------------------------------

        const monthlySalesResult =
            await pool.query(
                `
                SELECT
                    COALESCE(
                        SUM(i.grand_total),
                        0
                    ) AS monthly_sales

                FROM invoices i

                INNER JOIN customers c
                    ON c.id = i.customer_id

                WHERE c.dealer_id = $1

                AND DATE_TRUNC(
                    'month',
                    i.invoice_date
                )
                =
                DATE_TRUNC(
                    'month',
                    CURRENT_DATE
                )
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // PENDING PAYMENTS
        // ------------------------------------------------

        const pendingPaymentsResult =
            await pool.query(
                `
                SELECT
                    COALESCE(
                        SUM(
                            CASE
                                WHEN i.payment_status <> 'Paid'
                                THEN i.grand_total
                                ELSE 0
                            END
                        ),
                        0
                    ) AS pending_payments

                FROM invoices i

                INNER JOIN customers c
                    ON c.id = i.customer_id

                WHERE c.dealer_id = $1
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // CUSTOMER OUTSTANDING
        // ------------------------------------------------

        const outstandingResult =
            await pool.query(
                `
                SELECT

                    COALESCE(
                        SUM(outstanding_amount),
                        0
                    ) AS customer_outstanding

                FROM customers

                WHERE dealer_id = $1
                `,
                [dealerId]
            );


        // ------------------------------------------------
        // RESPONSE
        // ------------------------------------------------

        const customerSummary =
            customersResult.rows[0];

        const commission =
            commissionResult.rows[0];

        const payout =
            payoutResult.rows[0];


        res.json({

            success: true,

            message:
                'Dealer dashboard fetched successfully',


            // --------------------------------------------
            // DEALER PROFILE
            // --------------------------------------------

            dealer: {

                id: dealer.id,

                dealer_code:
                    dealer.dealer_code,

                dealer_name:
                    dealer.owner_name,

                company_name:
                    dealer.company_name,

                mobile:
                    dealer.phone,

                email:
                    dealer.email,

                gst_number:
                    dealer.gst_number,

                address:
                    dealer.address,

                branch:
                    dealer.branch_name,

                commission_rate:
                    toNumber(
                        dealer.commission_rate
                    ),

                credit_limit:
                    toNumber(
                        dealer.credit_limit
                    ),

                credit_utilized:
                    toNumber(
                        dealer.credit_utilized
                    ),

                account_status:
                    dealer.is_active
                        ? 'Active'
                        : 'Inactive',

                kyc_status:
                    dealer.kyc_status

            },


            // --------------------------------------------
            // BANK & PAYOUT
            // --------------------------------------------

            bank_payout: {

                bank_name:
                    dealer.bank_name,

                account_number:
                    dealer.account_number,

                ifsc_code:
                    dealer.ifsc_code,

                upi_id:
                    dealer.upi_id,

                pending_payout:
                    toNumber(
                        payout.pending_payout
                    ),

                last_payout:
                    toNumber(
                        payout.last_payout
                    ),

                kyc_status:
                    dealer.kyc_status

            },


            // --------------------------------------------
            // SUMMARY CARDS
            // --------------------------------------------

            summary: {

                total_customers:
                    Number(
                        customerSummary.total_customers
                    ),

                active_customers:
                    Number(
                        customerSummary.active_customers
                    ),

                total_commission:
                    toNumber(
                        commission.total_commission
                    ),

                pending_commission:
                    toNumber(
                        commission.pending_commission
                    ),

                paid_commission:
                    toNumber(
                        commission.paid_commission
                    ),

                active_licenses:
                    Number(
                        licensesResult.rows[0]
                            .active_licenses
                    ),

                pending_payout:
                    toNumber(
                        payout.pending_payout
                    ),

                todays_sales:
                    toNumber(
                        todaySalesResult.rows[0]
                            .todays_sales
                    ),

                monthly_sales:
                    toNumber(
                        monthlySalesResult.rows[0]
                            .monthly_sales
                    ),

                pending_payments:
                    toNumber(
                        pendingPaymentsResult.rows[0]
                            .pending_payments
                    ),

                customer_outstanding:
                    toNumber(
                        outstandingResult.rows[0]
                            .customer_outstanding
                    ),

                active_referrals: 0,

                pending_followups: 0

            },


            // --------------------------------------------
            // SALES & BILLING
            // --------------------------------------------

            sales_billing: {

                todays_sales:
                    toNumber(
                        todaySalesResult.rows[0]
                            .todays_sales
                    ),

                monthly_sales:
                    toNumber(
                        monthlySalesResult.rows[0]
                            .monthly_sales
                    ),

                pending_payments:
                    toNumber(
                        pendingPaymentsResult.rows[0]
                            .pending_payments
                    ),

                customer_outstanding:
                    toNumber(
                        outstandingResult.rows[0]
                            .customer_outstanding
                    ),

                monthly_target:
                    toNumber(
                        dealer.monthly_target
                    )

            }

        });

    } catch (error) {

        console.error(
            'Dealer dashboard error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer dashboard',

            error:
                error.message

        });
    }
};


// ======================================================
// GET DEALER CUSTOMERS
// ======================================================

exports.getDealerCustomers = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;

        const search =
            req.query.search;


        let query = `
            SELECT

                id,

                customer_code,

                customer_name,

                business_name,

                contact_number,

                email,

                address,

                gstin,

                business_registration_number,

                tariff_plan,

                license_key,

                license_status,

                subscription_start,

                subscription_expiry,

                subscription_status,

                commission_structure,

                commission_percentage,

                credit_limit,

                outstanding_amount,

                parent_dealer_mapping,

                account_status,

                last_follow_up,

                created_at,

                updated_at

            FROM customers

            WHERE dealer_id = $1
        `;


        const values = [
            dealerId
        ];


        if (search) {

            query += `
                AND (
                    customer_name ILIKE $2
                    OR business_name ILIKE $2
                    OR contact_number ILIKE $2
                    OR email ILIKE $2
                    OR customer_code ILIKE $2
                )
            `;

            values.push(
                `%${search}%`
            );
        }


        query += `
            ORDER BY id DESC
        `;


        const result =
            await pool.query(
                query,
                values
            );


        const customers =
            result.rows.map(customer => ({

                id:
                    customer.id,

                customer_code:
                    customer.customer_code,

                customer:
                    customer.customer_name,

                business_name:
                    customer.business_name,

                contact: {

                    phone:
                        customer.contact_number,

                    email:
                        customer.email

                },

                plan:
                    customer.tariff_plan,

                license: {

                    key:
                        customer.license_key,

                    status:
                        customer.license_status

                },

                valid_till:
                    customer.subscription_expiry,

                outstanding:
                    toNumber(
                        customer.outstanding_amount
                    ),

                status:
                    customer.account_status,

                last_follow_up:
                    customer.last_follow_up,

                // Full form data
                customer_name:
                    customer.customer_name,

                contact_number:
                    customer.contact_number,

                email:
                    customer.email,

                address:
                    customer.address,

                gstin:
                    customer.gstin,

                business_registration_number:
                    customer.business_registration_number,

                tariff_plan:
                    customer.tariff_plan,

                license_key:
                    customer.license_key,

                license_status:
                    customer.license_status,

                subscription_start:
                    customer.subscription_start,

                subscription_expiry:
                    customer.subscription_expiry,

                subscription_status:
                    customer.subscription_status,

                commission_structure:
                    customer.commission_structure,

                commission_percentage:
                    toNumber(
                        customer.commission_percentage
                    ),

                credit_limit:
                    toNumber(
                        customer.credit_limit
                    ),

                parent_dealer_mapping:
                    customer.parent_dealer_mapping,

                account_status:
                    customer.account_status

            }));


        res.json({

            success: true,

            message:
                'Dealer customers fetched successfully',

            count:
                customers.length,

            customers

        });

    } catch (error) {

        console.error(
            'Dealer customers error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer customers',

            error:
                error.message

        });
    }
};


// ======================================================
// GET SINGLE CUSTOMER
// ======================================================

exports.getCustomerById = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;

        const customerId =
            req.params.customerId;


        const result =
            await pool.query(
                `
                SELECT *
                FROM customers

                WHERE id = $1
                AND dealer_id = $2
                `,
                [
                    customerId,
                    dealerId
                ]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Customer not found'

            });
        }


        res.json({

            success: true,

            message:
                'Customer fetched successfully',

            customer:
                result.rows[0]

        });

    } catch (error) {

        console.error(
            'Get customer error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch customer',

            error:
                error.message

        });
    }
};


// ======================================================
// CREATE CUSTOMER
// ======================================================

exports.createCustomer = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const {

            customer_name,

            business_name,

            contact_number,

            email,

            address,

            gstin,

            business_registration_number,

            tariff_plan,

            license_key,

            license_status,

            subscription_start,

            subscription_expiry,

            subscription_status,

            commission_structure,

            commission_percentage,

            credit_limit,

            parent_dealer_mapping,

            account_status

        } = req.body;


        // ----------------------------------------------
        // REQUIRED FIELDS
        // ----------------------------------------------

        if (!customer_name) {

            return res.status(400).json({

                success: false,

                message:
                    'Customer name is required'

            });
        }


        if (!contact_number) {

            return res.status(400).json({

                success: false,

                message:
                    'Contact number is required'

            });
        }


        // ----------------------------------------------
        // CHECK DEALER
        // ----------------------------------------------

        const dealer =
            await getDealerById(
                dealerId
            );


        if (!dealer) {

            return res.status(404).json({

                success: false,

                message:
                    'Dealer not found'

            });
        }


        // ----------------------------------------------
        // GENERATE CUSTOMER CODE
        // ----------------------------------------------

        const codeResult =
            await pool.query(
                `
                SELECT
                    COALESCE(
                        MAX(
                            CAST(
                                SUBSTRING(
                                    customer_code
                                    FROM 4
                                )
                                AS INTEGER
                            )
                        ),
                        2100
                    ) + 1 AS next_code

                FROM customers

                WHERE customer_code
                    LIKE 'DC-%'
                `
            );


        const nextCode =
            codeResult.rows[0].next_code;


        const customerCode =
            `DC-${nextCode}`;


        // ----------------------------------------------
        // PARENT DEALER
        // ----------------------------------------------

        const parentMapping =
            parent_dealer_mapping ||
            `Direct — ${dealer.company_name}`;


        // ----------------------------------------------
        // INSERT
        // ----------------------------------------------

        const result =
            await pool.query(
                `
                INSERT INTO customers (

                    dealer_id,

                    customer_code,

                    customer_name,

                    business_name,

                    contact_number,

                    email,

                    address,

                    gstin,

                    business_registration_number,

                    tariff_plan,

                    license_key,

                    license_status,

                    subscription_start,

                    subscription_expiry,

                    subscription_status,

                    commission_structure,

                    commission_percentage,

                    credit_limit,

                    outstanding_amount,

                    parent_dealer_mapping,

                    account_status,

                    last_follow_up,

                    created_at,

                    updated_at

                )

                VALUES (

                    $1,
                    $2,
                    $3,
                    $4,
                    $5,
                    $6,
                    $7,
                    $8,
                    $9,
                    $10,
                    $11,
                    $12,
                    $13,
                    $14,
                    $15,
                    $16,
                    $17,
                    $18,
                    0,
                    $19,
                    $20,
                    NULL,
                    NOW(),
                    NOW()

                )

                RETURNING *
                `,
                [

                    dealerId,

                    customerCode,

                    customer_name,

                    business_name || null,

                    contact_number,

                    email || null,

                    address || null,

                    gstin || null,

                    business_registration_number || null,

                    tariff_plan || null,

                    license_key || null,

                    license_status || 'Active',

                    subscription_start || null,

                    subscription_expiry || null,

                    subscription_status || 'Active',

                    commission_structure || null,

                    commission_percentage || 0,

                    credit_limit || 0,

                    parentMapping,

                    account_status || 'Active'

                ]
            );


        res.status(201).json({

            success: true,

            message:
                'Customer created successfully',

            customer:
                result.rows[0]

        });

    } catch (error) {

        if (error.code === '23505' && /license_key/.test(error.constraint || '')) {
            return res.status(409).json({ success: false, message: 'That license key is already issued' });
        }

        console.error(
            'Create customer error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to create customer',

            error:
                error.message

        });
    }
};


// ======================================================
// UPDATE CUSTOMER
// ======================================================

exports.updateCustomer = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;

        const customerId =
            req.params.customerId;


        const {

            customer_name,

            business_name,

            contact_number,

            email,

            address,

            gstin,

            business_registration_number,

            tariff_plan,

            license_key,

            license_status,

            subscription_start,

            subscription_expiry,

            subscription_status,

            commission_structure,

            commission_percentage,

            credit_limit,

            outstanding_amount,

            parent_dealer_mapping,

            account_status,

            last_follow_up

        } = req.body;


        const result =
            await pool.query(
                `
                UPDATE customers

                SET

                    customer_name =
                        COALESCE(
                            $1,
                            customer_name
                        ),

                    business_name =
                        COALESCE(
                            $2,
                            business_name
                        ),

                    contact_number =
                        COALESCE(
                            $3,
                            contact_number
                        ),

                    email =
                        COALESCE(
                            $4,
                            email
                        ),

                    address =
                        COALESCE(
                            $5,
                            address
                        ),

                    gstin =
                        COALESCE(
                            $6,
                            gstin
                        ),

                    business_registration_number =
                        COALESCE(
                            $7,
                            business_registration_number
                        ),

                    tariff_plan =
                        COALESCE(
                            $8,
                            tariff_plan
                        ),

                    license_key =
                        COALESCE(
                            $9,
                            license_key
                        ),

                    license_status =
                        COALESCE(
                            $10,
                            license_status
                        ),

                    subscription_start =
                        COALESCE(
                            $11,
                            subscription_start
                        ),

                    subscription_expiry =
                        COALESCE(
                            $12,
                            subscription_expiry
                        ),

                    subscription_status =
                        COALESCE(
                            $13,
                            subscription_status
                        ),

                    commission_structure =
                        COALESCE(
                            $14,
                            commission_structure
                        ),

                    commission_percentage =
                        COALESCE(
                            $15,
                            commission_percentage
                        ),

                    credit_limit =
                        COALESCE(
                            $16,
                            credit_limit
                        ),

                    outstanding_amount =
                        COALESCE(
                            $17,
                            outstanding_amount
                        ),

                    parent_dealer_mapping =
                        COALESCE(
                            $18,
                            parent_dealer_mapping
                        ),

                    account_status =
                        COALESCE(
                            $19,
                            account_status
                        ),

                    last_follow_up =
                        COALESCE(
                            $20,
                            last_follow_up
                        ),

                    updated_at = NOW()

                WHERE id = $21
                AND dealer_id = $22

                RETURNING *
                `,
                [

                    customer_name,

                    business_name,

                    contact_number,

                    email,

                    address,

                    gstin,

                    business_registration_number,

                    tariff_plan,

                    license_key,

                    license_status,

                    subscription_start,

                    subscription_expiry,

                    subscription_status,

                    commission_structure,

                    commission_percentage,

                    credit_limit,

                    // Outstanding comes from invoices and payments; a dealer
                    // cannot write it off by editing the customer.
                    null,

                    parent_dealer_mapping,

                    account_status,

                    last_follow_up,

                    customerId,

                    dealerId

                ]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Customer not found'

            });
        }


        res.json({

            success: true,

            message:
                'Customer updated successfully',

            customer:
                result.rows[0]

        });

    } catch (error) {

        if (error.code === '23505' && /license_key/.test(error.constraint || '')) {
            return res.status(409).json({ success: false, message: 'That license key is already issued' });
        }

        console.error(
            'Update customer error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to update customer',

            error:
                error.message

        });
    }
};


// ======================================================
// DELETE CUSTOMER
// ======================================================

exports.deleteCustomer = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;

        const customerId =
            req.params.customerId;


        const result =
            await pool.query(
                `
                DELETE FROM customers

                WHERE id = $1
                AND dealer_id = $2

                RETURNING id, customer_code
                `,
                [
                    customerId,
                    dealerId
                ]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Customer not found'

            });
        }


        res.json({

            success: true,

            message:
                'Customer deleted successfully',

            customer:
                result.rows[0]

        });

    } catch (error) {

        console.error(
            'Delete customer error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to delete customer',

            error:
                error.message

        });
    }
};


// ======================================================
// DEALER COMMISSIONS
// ======================================================

exports.getDealerCommissions = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const result =
            await pool.query(
                `
                SELECT

                    dc.id,

                    dc.dealer_id,

                    dc.sale_id,

                    dc.commission_type,

                    dc.level,

                    dc.base_amount,

                    dc.gross_commission,

                    dc.tds_percentage,

                    dc.tds_amount,

                    dc.net_commission,

                    dc.reference,

                    dc.customer_name,

                    dc.commission_percent,

                    dc.status,

                    dc.created_at

                FROM dealer_commissions dc

                WHERE dc.dealer_id = $1

                ORDER BY dc.created_at DESC
                `,
                [dealerId]
            );


        res.json({

            success: true,

            message:
                'Dealer commissions fetched successfully',

            commissions:
                result.rows

        });

    } catch (error) {

        console.error(
            'Dealer commissions error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer commissions',

            error:
                error.message

        });
    }
};


// ======================================================
// DEALER PAYOUTS
// ======================================================

exports.getDealerPayouts = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const result =
            await pool.query(
                `
                SELECT

                    id,

                    payout_id,

                    dealer_id,

                    amount,

                    payout_status,

                    payment_reference,

                    payment_method,

                    transfer_status,

                    paid_at,

                    created_at,

                    updated_at

                FROM payouts

                WHERE dealer_id = $1

                ORDER BY created_at DESC
                `,
                [dealerId]
            );


        res.json({

            success: true,

            message:
                'Dealer payouts fetched successfully',

            // What a new payout request may ask for.
            eligible_amount:
                await eligiblePayoutAmount(pool, dealerId),

            payouts:
                result.rows

        });

    } catch (error) {

        console.error(
            'Dealer payouts error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer payouts',

            error:
                error.message

        });
    }
};


// ======================================================
// PAYOUT REQUEST
// POST /api/dealers/:dealerId/payout-requests
// ======================================================

/**
 * Approved commission (net of TDS) not yet covered by a payout that is
 * pending, approved or paid. `db` is the pool or a client in a transaction.
 */
async function eligiblePayoutAmount(db, dealerId) {
    const { rows } = await db.query(
        `SELECT
            COALESCE((SELECT SUM(net_commission) FROM dealer_commissions
                       WHERE dealer_id = $1 AND status IN ('Approved', 'Paid')), 0)
          - COALESCE((SELECT SUM(amount) FROM payouts
                       WHERE dealer_id = $1
                         AND COALESCE(payout_status, 'Pending') IN ('Pending', 'Approved', 'Paid')), 0)
          AS eligible`,
        [dealerId]
    );
    return Math.max(0, Number(rows[0].eligible) || 0);
}

const PAYOUT_METHODS = ['Bank Transfer', 'UPI'];

exports.requestPayout = async (req, res) => {
    const dealerId = req.params.dealerId;
    const amount = Math.round(Number(req.body.amount) * 100) / 100;
    const method = req.body.method;
    const details = String(req.body.details ?? '').trim();
    const remarks = String(req.body.remarks ?? '').trim();

    if (!(amount > 0)) {
        return res.status(400).json({ success: false, message: 'Amount must be greater than zero' });
    }
    if (!PAYOUT_METHODS.includes(method)) {
        return res.status(400).json({ success: false, message: `Method must be one of: ${PAYOUT_METHODS.join(', ')}` });
    }
    if (!details) {
        return res.status(400).json({ success: false, message: 'Bank account or UPI details are required' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        // One request at a time per dealer, so two clicks cannot both pass the balance check.
        await client.query('SELECT id FROM dealers WHERE id = $1 FOR UPDATE', [dealerId]);

        const eligible = await eligiblePayoutAmount(client, dealerId);
        if (amount > eligible) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                success: false,
                message: `You can request up to ₹${eligible.toLocaleString('en-IN')}`,
                eligible_amount: eligible
            });
        }

        const inserted = await client.query(
            `INSERT INTO payouts
                (dealer_id, amount, payout_status, payment_method, transfer_status, notes, paid_at, created_at, updated_at)
             VALUES ($1, $2, 'Pending', $3, 'Not Initiated', $4, NULL, NOW(), NOW())
             RETURNING id`,
            [dealerId, amount, method, [`${method}: ${details}`, remarks].filter(Boolean).join('\n')]
        );
        const { rows } = await client.query(
            `UPDATE payouts SET payout_id = 'PO-' || id WHERE id = $1
             RETURNING id, payout_id, amount, payout_status, payment_method, transfer_status, created_at`,
            [inserted.rows[0].id]
        );
        await client.query('COMMIT');

        await auditLogsController.createAuditLog?.({
            user_id: req.user.id,
            user_name: req.user.email,
            action_type: 'CREATE',
            module_name: 'Dealer Payouts',
            record_id: rows[0].id,
            description: `Payout request ${rows[0].payout_id} for ${amount}`,
            ip_address: req.ip,
            user_agent: req.get('user-agent')
        });

        return res.status(201).json({ success: true, message: 'Payout request submitted', payout: rows[0] });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Dealer payout request error:', error);
        return res.status(500).json({ success: false, message: 'Failed to submit payout request' });
    } finally {
        client.release();
    }
};


// ======================================================
// DEALER LICENSES
// ======================================================

exports.getDealerLicenses = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const result =
            await pool.query(
                `
                SELECT

                    id,

                    customer_code,

                    customer_name,

                    business_name,

                    license_key,

                    license_status,

                    tariff_plan,

                    subscription_start,

                    subscription_expiry,

                    subscription_status

                FROM customers

                WHERE dealer_id = $1

                ORDER BY id DESC
                `,
                [dealerId]
            );


        res.json({

            success: true,

            message:
                'Dealer licenses fetched successfully',

            licenses:
                result.rows

        });

    } catch (error) {

        console.error(
            'Dealer licenses error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer licenses',

            error:
                error.message

        });
    }
};


// ======================================================
// DEALER REFERRALS
// ======================================================

exports.getDealerReferrals = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const dealerResult =
            await pool.query(
                `
                SELECT

                    id,
                    dealer_code,
                    company_name,
                    owner_name

                FROM dealers

                WHERE id = $1
                `,
                [dealerId]
            );


        if (dealerResult.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Dealer not found'

            });
        }


        const referralResult =
            await pool.query(
                `
                SELECT

                    id,
                    referral_number,
                    referral_code,
                    full_name,
                    email,
                    phone,
                    customer_count,
                    total_commission,
                    paid_commission,
                    pending_commission,
                    approved_commission,
                    payout_status,
                    is_active,
                    created_at

                FROM referrals

                WHERE dealer_id = $1

                ORDER BY id ASC
                `,
                [dealerId]
            );


        const summaryResult =
            await pool.query(
                `
                SELECT

                    COUNT(*)::INTEGER
                    AS total_referrals,

                    COUNT(*) FILTER (
                        WHERE is_active = true
                    )::INTEGER
                    AS active_referrals,

                    COALESCE(
                        SUM(customer_count),
                        0
                    )::INTEGER
                    AS referred_customers,

                    COALESCE(
                        SUM(total_commission),
                        0
                    ) AS referral_commission

                FROM referrals

                WHERE dealer_id = $1
                `,
                [dealerId]
            );


        const summary =
            summaryResult.rows[0];


        res.json({

            success: true,

            message:
                'Dealer referrals fetched successfully',

            dealer: {

                id:
                    dealerResult.rows[0].id,

                dealer_code:
                    dealerResult.rows[0].dealer_code,

                company_name:
                    dealerResult.rows[0].company_name,

                owner_name:
                    dealerResult.rows[0].owner_name

            },

            summary: {

                total_referrals:
                    Number(
                        summary.total_referrals
                    ),

                active_referrals:
                    Number(
                        summary.active_referrals
                    ),

                referred_customers:
                    Number(
                        summary.referred_customers
                    ),

                referral_commission:
                    Number(
                        summary.referral_commission
                    )

            },

            referrals:
                referralResult.rows

        });

    } catch (error) {

        console.error(
            'Dealer referrals error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer referrals',

            error:
                error.message

        });
    }
};


// ======================================================
// DEALER OFFERS
// ======================================================

exports.getDealerOffers = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const result =
            await pool.query(
                `
                SELECT

                    id,
                    offer_code,
                    offer_name,
                    description,
                    offer_type,
                    dealer_id,
                    discount_type,
                    discount_value,
                    max_discount_amount,
                    usage_limit,
                    valid_from,
                    valid_until,
                    is_active

                FROM offers

                WHERE

                    offer_type = 'GENERAL'

                    OR

                    (
                        offer_type = 'DEALER'
                        AND dealer_id = $1
                    )

                ORDER BY id DESC
                `,
                [dealerId]
            );


        res.json({

            success: true,

            message:
                'Dealer offers fetched successfully',

            offers:
                result.rows

        });

    } catch (error) {

        console.error(
            'Dealer offers error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer offers',

            error:
                error.message

        });
    }
};


// ======================================================
// DEALER NOTIFICATIONS
// ======================================================

exports.getDealerNotifications = async (req, res) => {

    try {

        const dealer =
            await pool.query(
                `
                SELECT

                    company_name,
                    email,
                    phone

                FROM dealers

                WHERE id = $1
                `,
                [req.params.dealerId]
            );


        if (dealer.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Dealer not found'

            });
        }


        const d =
            dealer.rows[0];


        const result =
            await pool.query(
                `
                SELECT

                    id,
                    notification_type,
                    recipient_name,
                    recipient_email,
                    recipient_phone,
                    title,
                    message,
                    status,
                    sent_at,
                    created_at

                FROM notifications

                WHERE

                    recipient_email = $1

                    OR

                    recipient_phone = $2

                ORDER BY created_at DESC
                `,
                [
                    d.email,
                    d.phone
                ]
            );


        res.json({

            success: true,

            message:
                'Dealer notifications fetched successfully',

            notifications:
                result.rows

        });

    } catch (error) {

        console.error(
            'Dealer notifications error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer notifications',

            error:
                error.message

        });
    }
};


exports.getDealerSalesBilling = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const result =
            await pool.query(
                `
                SELECT

                    i.id,

                    i.invoice_number,

                    i.customer_id,

                    c.customer_name,

                    i.invoice_date,

                    i.due_date,

                    i.subtotal,

                    i.discount_amount,

                    i.tax_amount,

                    i.round_off,

                    i.grand_total,

                    i.payment_status,

                    i.status

                FROM invoices i

                INNER JOIN customers c
                    ON c.id = i.customer_id

                WHERE c.dealer_id = $1

                ORDER BY
                    i.invoice_date DESC
                `,
                [dealerId]
            );


        res.json({

            success: true,

            message:
                'Dealer sales and billing fetched successfully',

            invoices:
                result.rows

        });

    } catch (error) {

        console.error(
            'Dealer sales billing error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer sales and billing',

            error:
                error.message

        });
    }
};

exports.getDealerFollowUps = async (req, res) => {

    try {

        const dealerId =
            req.params.dealerId;


        const result =
            await pool.query(
                `
                SELECT

                    c.id AS customer_id,

                    c.customer_code,

                    c.customer_name,

                    c.contact_number,

                    c.email,

                    c.last_follow_up

                FROM customers c

                WHERE c.dealer_id = $1

                AND c.last_follow_up IS NOT NULL

                ORDER BY
                    c.last_follow_up ASC
                `,
                [dealerId]
            );


        res.json({

            success: true,

            message:
                'Dealer follow-ups fetched successfully',

            followUps:
                result.rows

        });

    } catch (error) {

        console.error(
            'Dealer follow-ups error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to fetch dealer follow-ups',

            error:
                error.message

        });
    }
};