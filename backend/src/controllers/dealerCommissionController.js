const db = require('../config/db');


const createCommission = async (req, res) => {
    try {

        const {
            customer_name,
            reference,
            transaction_amount,
            commission_percent,
            status,
            commission_date
        } = req.body;



        if (!customer_name) {
            return res.status(400).json({
                success: false,
                message: 'Customer is required'
            });
        }


        if (!reference) {
            return res.status(400).json({
                success: false,
                message: 'Reference is required'
            });
        }


        if (
            transaction_amount === undefined ||
            transaction_amount === null ||
            transaction_amount === ''
        ) {
            return res.status(400).json({
                success: false,
                message: 'Transaction amount is required'
            });
        }


        if (
            commission_percent === undefined ||
            commission_percent === null ||
            commission_percent === ''
        ) {
            return res.status(400).json({
                success: false,
                message: 'Commission percentage is required'
            });
        }


        if (!commission_date) {
            return res.status(400).json({
                success: false,
                message: 'Date is required'
            });
        }


        // ---------------------------------------------
        // Convert numbers
        // ---------------------------------------------

        const transactionAmount =
            Number(transaction_amount);

        const commissionPercent =
            Number(commission_percent);


        if (
            Number.isNaN(transactionAmount) ||
            transactionAmount <= 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    'Transaction amount must be greater than 0'
            });
        }


    

        if (
            Number.isNaN(commissionPercent) ||
            commissionPercent <= 0
        ) {
            return res.status(400).json({
                success: false,
                message:
                    'Commission percentage must be greater than 0'
            });
        }


        if (commissionPercent > 100) {
            return res.status(400).json({
                success: false,
                message:
                    'Commission percentage cannot exceed 100'
            });
        }

        const allowedStatuses = [
            'Pending',
            'Approved',
            'Paid',
            'Rejected'
        ];


        const finalStatus =
            status || 'Pending';


        if (!allowedStatuses.includes(finalStatus)) {
            return res.status(400).json({
                success: false,
                message:
                    'Invalid commission status'
            });
        }


        const commissionAmount =
            Number(
                (
                    transactionAmount *
                    commissionPercent /
                    100
                ).toFixed(2)
            );

        const result = await db.query(
            `
            INSERT INTO dealer_commissions
            (
                customer_name,
                reference,
                transaction_amount,
                commission_percent,
                commission_amount,
                status,
                commission_date,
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
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            )
            RETURNING *
            `,
            [
                customer_name,
                reference,
                transactionAmount,
                commissionPercent,
                commissionAmount,
                finalStatus,
                commission_date
            ]
        );


        res.status(201).json({

            success: true,

            message:
                'Commission created successfully',

            commission:
                result.rows[0]

        });


    } catch (error) {

        console.error(
            'Create commission error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to create commission',

            error:
                error.message

        });

    }
};


const getAllCommissions = async (req, res) => {

    try {

        const {
            search,
            status
        } = req.query;


        let query = `
            SELECT
                id,
                customer_name,
                reference,
                transaction_amount,
                commission_percent,
                commission_amount,
                status,
                commission_date,
                created_at,
                updated_at
            FROM dealer_commissions
            WHERE 1 = 1
        `;


        const values = [];

        let index = 1;



        if (search) {

            query += `
                AND
                (
                    customer_name ILIKE $${index}
                    OR reference ILIKE $${index}
                )
            `;

            values.push(
                `%${search}%`
            );

            index++;

        }


       
        if (status) {

            query += `
                AND status = $${index}
            `;

            values.push(status);

            index++;

        }


        query += `
            ORDER BY commission_date DESC, id DESC
        `;


        const result =
            await db.query(
                query,
                values
            );


        res.status(200).json({

            success: true,

            count:
                result.rows.length,

            commissions:
                result.rows

        });


    } catch (error) {

        console.error(
            'Get commissions error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to fetch commissions',

            error:
                error.message

        });

    }
};


const getCommissionSummary = async (req, res) => {

    try {

        const result = await db.query(
            `
            SELECT

                COALESCE(
                    SUM(
                        CASE
                            WHEN status IN
                            ('Pending', 'Approved', 'Paid')
                            THEN commission_amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS total_earned,


                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'Pending'
                            THEN commission_amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS pending,


                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'Approved'
                            THEN commission_amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS approved,


                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'Paid'
                            THEN commission_amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS paid


            FROM dealer_commissions
            `
        );


        const row =
            result.rows[0];


        res.status(200).json({

            success: true,

            summary: {

                totalEarned:
                    Number(row.total_earned),

                pending:
                    Number(row.pending),

                approved:
                    Number(row.approved),

                paid:
                    Number(row.paid)

            }

        });


    } catch (error) {

        console.error(
            'Commission summary error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to fetch commission summary',

            error:
                error.message

        });

    }
};


const getCommissionById = async (req, res) => {

    try {

        const {
            id
        } = req.params;


        const result = await db.query(
            `
            SELECT
                id,
                customer_name,
                reference,
                transaction_amount,
                commission_percent,
                commission_amount,
                status,
                commission_date,
                created_at,
                updated_at
            FROM dealer_commissions
            WHERE id = $1
            `,
            [id]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Commission not found'

            });

        }


        res.status(200).json({

            success: true,

            commission:
                result.rows[0]

        });


    } catch (error) {

        console.error(
            'Get commission error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to fetch commission',

            error:
                error.message

        });

    }
};


const updateCommission = async (req, res) => {

    try {

        const {
            id
        } = req.params;


        const {
            customer_name,
            reference,
            transaction_amount,
            commission_percent,
            status,
            commission_date
        } = req.body;



        const existing =
            await db.query(
                `
                SELECT *
                FROM dealer_commissions
                WHERE id = $1
                `,
                [id]
            );


        if (existing.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Commission not found'

            });

        }


        const current =
            existing.rows[0];



        const finalCustomer =
            customer_name !== undefined
                ? customer_name
                : current.customer_name;


        const finalReference =
            reference !== undefined
                ? reference
                : current.reference;


        const finalTransactionAmount =
            transaction_amount !== undefined
                ? Number(transaction_amount)
                : Number(current.transaction_amount);


        const finalCommissionPercent =
            commission_percent !== undefined
                ? Number(commission_percent)
                : Number(current.commission_percent);


        const finalStatus =
            status !== undefined
                ? status
                : current.status;


        const finalDate =
            commission_date !== undefined
                ? commission_date
                : current.commission_date;



        if (!finalCustomer) {

            return res.status(400).json({

                success: false,

                message:
                    'Customer is required'

            });

        }


        if (!finalReference) {

            return res.status(400).json({

                success: false,

                message:
                    'Reference is required'

            });

        }


        if (
            Number.isNaN(finalTransactionAmount) ||
            finalTransactionAmount <= 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid transaction amount'

            });

        }


        if (
            Number.isNaN(finalCommissionPercent) ||
            finalCommissionPercent <= 0 ||
            finalCommissionPercent > 100
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid commission percentage'

            });

        }


        const allowedStatuses = [
            'Pending',
            'Approved',
            'Paid',
            'Rejected'
        ];


        if (
            !allowedStatuses.includes(
                finalStatus
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid commission status'

            });

        }


       

        const commissionAmount =
            Number(
                (
                    finalTransactionAmount *
                    finalCommissionPercent /
                    100
                ).toFixed(2)
            );


   
        const result =
            await db.query(
                `
                UPDATE dealer_commissions

                SET

                    customer_name =
                        $1,

                    reference =
                        $2,

                    transaction_amount =
                        $3,

                    commission_percent =
                        $4,

                    commission_amount =
                        $5,

                    status =
                        $6,

                    commission_date =
                        $7,

                    updated_at =
                        CURRENT_TIMESTAMP

                WHERE id = $8

                RETURNING *
                `,
                [
                    finalCustomer,
                    finalReference,
                    finalTransactionAmount,
                    finalCommissionPercent,
                    commissionAmount,
                    finalStatus,
                    finalDate,
                    id
                ]
            );


        res.status(200).json({

            success: true,

            message:
                'Commission updated successfully',

            commission:
                result.rows[0]

        });


    } catch (error) {

        console.error(
            'Update commission error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to update commission',

            error:
                error.message

        });

    }
};

const deleteCommission = async (req, res) => {

    try {

        const {
            id
        } = req.params;


        const result =
            await db.query(
                `
                DELETE FROM dealer_commissions
                WHERE id = $1
                RETURNING *
                `,
                [id]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Commission not found'

            });

        }


        res.status(200).json({

            success: true,

            message:
                'Commission deleted successfully',

            commission:
                result.rows[0]

        });


    } catch (error) {

        console.error(
            'Delete commission error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to delete commission',

            error:
                error.message

        });

    }
};

const updateCommissionStatus = async (req, res) => {

    try {

        const {
            id
        } = req.params;


        const {
            status
        } = req.body;


        const allowedStatuses = [
            'Pending',
            'Approved',
            'Paid',
            'Rejected'
        ];


        if (
            !allowedStatuses.includes(status)
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid commission status'

            });

        }


        const result =
            await db.query(
                `
                UPDATE dealer_commissions

                SET
                    status = $1,
                    updated_at = CURRENT_TIMESTAMP

                WHERE id = $2

                RETURNING *
                `,
                [
                    status,
                    id
                ]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Commission not found'

            });

        }


        res.status(200).json({

            success: true,

            message:
                'Commission status updated successfully',

            commission:
                result.rows[0]

        });


    } catch (error) {

        console.error(
            'Update commission status error:',
            error
        );


        res.status(500).json({

            success: false,

            message:
                'Failed to update commission status',

            error:
                error.message

        });

    }
};


module.exports = {

    createCommission,

    getAllCommissions,

    getCommissionSummary,

    getCommissionById,

    updateCommission,

    deleteCommission,

    updateCommissionStatus

};