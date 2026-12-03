const pool = require('../config/db');


// =====================================================
// BILLING OPTIONS
// =====================================================

exports.getBillingOptions = async (req, res) => {
    try {

        return res.status(200).json({
            success: true,

            documentTypes: [
                'GST Invoice',
                'Non-GST Invoice',
                'Estimate',
                'Delivery Challan',
                'Credit Note'
            ],

            gstRates: [
                0,
                18
            ],

            statuses: [
                'Draft',
                'Issued',
                'Paid'
            ]
        });

    } catch (error) {

        console.error(
            'Billing Options Error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Failed to fetch billing options',
            error: error.message
        });
    }
};



// =====================================================
// GET BILLING PAGE
// SUMMARY + LIST
// =====================================================

exports.getBillingDocuments = async (req, res) => {

    try {

        const {
            search = '',
            document_type = 'All documents'
        } = req.query;


        let conditions = [];
        let values = [];

        // =================================================
        // SEARCH
        // =================================================

        if (search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            conditions.push(`
                (
                    document_number ILIKE $${values.length}
                    OR party ILIKE $${values.length}
                    OR status ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // DOCUMENT TYPE FILTER
        // =================================================

        if (
            document_type &&
            document_type !== 'All documents' &&
            document_type !== 'All'
        ) {

            values.push(document_type);

            conditions.push(
                `document_type = $${values.length}`
            );
        }


        // =================================================
        // WHERE
        // =================================================

        const whereClause =
            conditions.length > 0
                ? `WHERE ${conditions.join(' AND ')}`
                : '';


        // =================================================
        // LIST
        // =================================================

        const listResult = await pool.query(
            `
            SELECT
                id,
                document_number,
                document_type,
                party,
                document_date,
                taxable_amount,
                gst_rate,
                gst_amount,
                total_amount,
                status,
                notes

            FROM billing_documents

            ${whereClause}

            ORDER BY
                document_date DESC,
                id DESC
            `,
            values
        );


        // =================================================
        // SUMMARY
        // =================================================

        const summaryResult = await pool.query(
            `
            SELECT

                COALESCE(
                    SUM(
                        CASE
                            WHEN document_type IN (
                                'GST Invoice',
                                'Non-GST Invoice'
                            )
                            THEN total_amount
                            ELSE 0
                        END
                    ),
                    0
                ) AS invoiced,


                COUNT(
                    CASE
                        WHEN document_type IN (
                            'GST Invoice',
                            'Non-GST Invoice'
                        )
                        THEN 1
                    END
                ) AS invoices,


                COUNT(
                    CASE
                        WHEN document_type = 'Estimate'
                        THEN 1
                    END
                ) AS estimates,


                COUNT(
                    CASE
                        WHEN document_type = 'Delivery Challan'
                        THEN 1
                    END
                ) AS delivery_challans,


                COUNT(
                    CASE
                        WHEN document_type = 'Credit Note'
                        THEN 1
                    END
                ) AS credit_notes


            FROM billing_documents

            ${whereClause}
            `,
            values
        );


        const summary =
            summaryResult.rows[0];


        // =================================================
        // RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            filters: {
                search:
                    search || '',

                documentType:
                    document_type || 'All documents'
            },

            summary: {

                invoiced:
                    Number(
                        summary.invoiced || 0
                    ),

                invoices:
                    Number(
                        summary.invoices || 0
                    ),

                estimates:
                    Number(
                        summary.estimates || 0
                    ),

                deliveryChallans:
                    Number(
                        summary.delivery_challans || 0
                    ),

                creditNotes:
                    Number(
                        summary.credit_notes || 0
                    )
            },

            documents:
                listResult.rows.map(document => ({

                    id:
                        document.id,

                    no:
                        document.document_number,

                    type:
                        document.document_type,

                    party:
                        document.party,

                    date:
                        document.document_date,

                    taxable:
                        Number(
                            document.taxable_amount || 0
                        ),

                    gstRate:
                        Number(
                            document.gst_rate || 0
                        ),

                    gst:
                        Number(
                            document.gst_amount || 0
                        ),

                    total:
                        Number(
                            document.total_amount || 0
                        ),

                    status:
                        document.status,

                    notes:
                        document.notes || ''
                }))
        });

    } catch (error) {

        console.error(
            'Get Billing Documents Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch billing documents',

            error:
                error.message
        });
    }
};



// =====================================================
// GET ONE BILLING DOCUMENT
// EDIT
// =====================================================

exports.getBillingDocumentById = async (req, res) => {

    try {

        const { id } = req.params;


        const result = await pool.query(
            `
            SELECT
                id,
                document_number,
                document_type,
                party,
                document_date,
                taxable_amount,
                gst_rate,
                gst_amount,
                total_amount,
                status,
                notes

            FROM billing_documents

            WHERE id = $1::integer
            `,
            [id]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Billing document not found'
            });
        }


        const document =
            result.rows[0];


        return res.status(200).json({

            success: true,

            document: {

                id:
                    document.id,

                no:
                    document.document_number,

                documentType:
                    document.document_type,

                customerParty:
                    document.party,

                date:
                    document.document_date,

                taxableAmount:
                    Number(
                        document.taxable_amount || 0
                    ),

                gstRate:
                    Number(
                        document.gst_rate || 0
                    ),

                gstAmount:
                    Number(
                        document.gst_amount || 0
                    ),

                total:
                    Number(
                        document.total_amount || 0
                    ),

                status:
                    document.status,

                notes:
                    document.notes || ''
            }
        });

    } catch (error) {

        console.error(
            'Get Billing Document Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch billing document',

            error:
                error.message
        });
    }
};



// =====================================================
// GENERATE DOCUMENT NUMBER
// =====================================================

const generateDocumentNumber = async (documentType) => {

    let prefix;


    switch (documentType) {

        case 'GST Invoice':
            prefix = 'GST';
            break;

        case 'Non-GST Invoice':
            prefix = 'NGS';
            break;

        case 'Estimate':
            prefix = 'EST';
            break;

        case 'Delivery Challan':
            prefix = 'DC';
            break;

        case 'Credit Note':
            prefix = 'CN';
            break;

        default:
            throw new Error(
                'Invalid document type'
            );
    }


    const result = await pool.query(
        `
        SELECT
            COUNT(*) + 1 AS next_number

        FROM billing_documents

        WHERE document_type = $1
        `,
        [documentType]
    );


    const nextNumber =
        Number(
            result.rows[0].next_number
        );


    return `${prefix}-${String(nextNumber).padStart(4, '0')}`;
};



// =====================================================
// CREATE BILLING DOCUMENT
// =====================================================

exports.createBillingDocument = async (req, res) => {

    try {

        const {
            document_type,
            party,
            date,
            taxable_amount,
            gst_rate,
            status,
            notes
        } = req.body;


        // =================================================
        // REQUIRED INPUTS
        // =================================================

        if (!document_type) {

            return res.status(400).json({

                success: false,

                message:
                    'Document type is required'
            });
        }


        if (!party) {

            return res.status(400).json({

                success: false,

                message:
                    'Customer / Party is required'
            });
        }


        if (!date) {

            return res.status(400).json({

                success: false,

                message:
                    'Date is required'
            });
        }


        if (
            taxable_amount === undefined ||
            taxable_amount === null ||
            taxable_amount === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Taxable amount is required'
            });
        }


        if (!status) {

            return res.status(400).json({

                success: false,

                message:
                    'Status is required'
            });
        }


        // =================================================
        // VALIDATE DOCUMENT TYPE
        // =================================================

        const allowedDocumentTypes = [

            'GST Invoice',
            'Non-GST Invoice',
            'Estimate',
            'Delivery Challan',
            'Credit Note'

        ];


        if (
            !allowedDocumentTypes.includes(
                document_type
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid document type'
            });
        }


        // =================================================
        // VALIDATE STATUS
        // =================================================

        const allowedStatuses = [

            'Draft',
            'Issued',
            'Paid'

        ];


        if (
            !allowedStatuses.includes(
                status
            )
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid status'
            });
        }


        // =================================================
        // GST RATE
        // =================================================

        const gstRate =
            Number(gst_rate || 0);


        // =================================================
        // TAXABLE
        // =================================================

        const taxableAmount =
            Number(taxable_amount);


        if (
            Number.isNaN(
                taxableAmount
            ) ||
            taxableAmount < 0
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Invalid taxable amount'
            });
        }


        // =================================================
        // GST CALCULATION
        // =================================================

        const gstAmount =
            Number(
                (
                    taxableAmount *
                    gstRate /
                    100
                ).toFixed(2)
            );


        // =================================================
        // TOTAL
        // =================================================

        const totalAmount =
            Number(
                (
                    taxableAmount +
                    gstAmount
                ).toFixed(2)
            );


        // =================================================
        // DOCUMENT NUMBER
        // =================================================

        const documentNumber =
            await generateDocumentNumber(
                document_type
            );


        // =================================================
        // INSERT
        // =================================================

        const result = await pool.query(
            `
            INSERT INTO billing_documents
            (
                document_number,
                document_type,
                party,
                document_date,
                taxable_amount,
                gst_rate,
                gst_amount,
                total_amount,
                status,
                notes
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
                $10
            )

            RETURNING
                id,
                document_number,
                document_type,
                party,
                document_date,
                taxable_amount,
                gst_rate,
                gst_amount,
                total_amount,
                status,
                notes
            `,
            [
                documentNumber,
                document_type,
                party,
                date,
                taxableAmount,
                gstRate,
                gstAmount,
                totalAmount,
                status,
                notes || null
            ]
        );


        const document =
            result.rows[0];


        return res.status(201).json({

            success: true,

            message:
                'Billing document created successfully.',

            document: {

                id:
                    document.id,

                no:
                    document.document_number,

                type:
                    document.document_type,

                party:
                    document.party,

                date:
                    document.document_date,

                taxable:
                    Number(
                        document.taxable_amount
                    ),

                gstRate:
                    Number(
                        document.gst_rate
                    ),

                gst:
                    Number(
                        document.gst_amount
                    ),

                total:
                    Number(
                        document.total_amount
                    ),

                status:
                    document.status,

                notes:
                    document.notes || ''
            }
        });

    } catch (error) {

        console.error(
            'Create Billing Document Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to create billing document',

            error:
                error.message
        });
    }
};



// =====================================================
// UPDATE BILLING DOCUMENT
// =====================================================

exports.updateBillingDocument = async (req, res) => {

    try {

        const { id } = req.params;


        const {
            document_type,
            party,
            date,
            taxable_amount,
            gst_rate,
            status,
            notes
        } = req.body;


        if (!document_type) {

            return res.status(400).json({

                success: false,

                message:
                    'Document type is required'
            });
        }


        if (!party) {

            return res.status(400).json({

                success: false,

                message:
                    'Customer / Party is required'
            });
        }


        if (!date) {

            return res.status(400).json({

                success: false,

                message:
                    'Date is required'
            });
        }


        if (
            taxable_amount === undefined ||
            taxable_amount === null ||
            taxable_amount === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Taxable amount is required'
            });
        }


        if (!status) {

            return res.status(400).json({

                success: false,

                message:
                    'Status is required'
            });
        }


        const taxableAmount =
            Number(taxable_amount);


        const gstRate =
            Number(gst_rate || 0);


        const gstAmount =
            Number(
                (
                    taxableAmount *
                    gstRate /
                    100
                ).toFixed(2)
            );


        const totalAmount =
            Number(
                (
                    taxableAmount +
                    gstAmount
                ).toFixed(2)
            );


        const result = await pool.query(
            `
            UPDATE billing_documents

            SET
                document_type = $1,
                party = $2,
                document_date = $3,
                taxable_amount = $4,
                gst_rate = $5,
                gst_amount = $6,
                total_amount = $7,
                status = $8,
                notes = $9,
                updated_at = CURRENT_TIMESTAMP

            WHERE id = $10::integer

            RETURNING
                id,
                document_number,
                document_type,
                party,
                document_date,
                taxable_amount,
                gst_rate,
                gst_amount,
                total_amount,
                status,
                notes
            `,
            [
                document_type,
                party,
                date,
                taxableAmount,
                gstRate,
                gstAmount,
                totalAmount,
                status,
                notes || null,
                id
            ]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Billing document not found'
            });
        }


        const document =
            result.rows[0];


        return res.status(200).json({

            success: true,

            message:
                'Billing document updated successfully.',

            document: {

                id:
                    document.id,

                no:
                    document.document_number,

                type:
                    document.document_type,

                party:
                    document.party,

                date:
                    document.document_date,

                taxable:
                    Number(
                        document.taxable_amount
                    ),

                gstRate:
                    Number(
                        document.gst_rate
                    ),

                gst:
                    Number(
                        document.gst_amount
                    ),

                total:
                    Number(
                        document.total_amount
                    ),

                status:
                    document.status,

                notes:
                    document.notes || ''
            }
        });

    } catch (error) {

        console.error(
            'Update Billing Document Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to update billing document',

            error:
                error.message
        });
    }
};



// =====================================================
// EXPORT BILLING DOCUMENTS
// =====================================================

exports.exportBillingDocuments = async (req, res) => {

    try {

        const {
            search = '',
            document_type = 'All documents'
        } = req.query;


        let conditions = [];
        let values = [];


        // =================================================
        // SEARCH
        // =================================================

        if (search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            conditions.push(`
                (
                    document_number ILIKE $${values.length}
                    OR party ILIKE $${values.length}
                    OR status ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // DOCUMENT TYPE
        // =================================================

        if (
            document_type &&
            document_type !== 'All documents' &&
            document_type !== 'All'
        ) {

            values.push(document_type);

            conditions.push(
                `document_type = $${values.length}`
            );
        }


        const whereClause =
            conditions.length > 0
                ? `WHERE ${conditions.join(' AND ')}`
                : '';


        const result = await pool.query(
            `
            SELECT
                document_number,
                document_type,
                party,
                document_date,
                taxable_amount,
                gst_rate,
                total_amount,
                status

            FROM billing_documents

            ${whereClause}

            ORDER BY
                document_date DESC,
                id DESC
            `,
            values
        );


        // =================================================
        // CSV
        // =================================================

        let csv =
            'No.,Type,Party,Date,Taxable,GST,Total,Status\n';


        for (
            const document of result.rows
        ) {

            const party =
                String(
                    document.party || ''
                ).replace(
                    /"/g,
                    '""'
                );


            csv +=
                `"${document.document_number}",` +
                `"${document.document_type}",` +
                `"${party}",` +
                `"${document.document_date}",` +
                `${Number(document.taxable_amount || 0)},` +
                `${Number(document.gst_rate || 0)}%,` +
                `${Number(document.total_amount || 0)},` +
                `"${document.status}"\n`;
        }


        const fileName =
            `Billing_Report_${new Date()
                .toISOString()
                .slice(0, 10)}.csv`;


        res.setHeader(
            'Content-Type',
            'text/csv; charset=utf-8'
        );


        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${fileName}"`
        );


        return res
            .status(200)
            .send(csv);


    } catch (error) {

        console.error(
            'Billing Export Error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Failed to export billing documents',

            error:
                error.message
        });
    }
};