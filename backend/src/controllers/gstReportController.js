const pool = require('../config/db');


// =====================================================
// GSTR-1 REPORT
// =====================================================

exports.getGSTR1Report = async (req, res) => {

    try {

        const result = await pool.query(`
            
            SELECT

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_taxable_value,

                COALESCE(
                    SUM(
                        grand_total * 18 / 118
                    ),
                    0
                ) AS estimated_tax_amount,

                COALESCE(
                    SUM(
                        grand_total
                        -
                        (
                            grand_total * 18 / 118
                        )
                    ),
                    0
                ) AS taxable_amount

            FROM invoices

        `);


        res.json({

            message:
                'GSTR-1 report fetched successfully',

            report:
                result.rows[0]

        });

    } catch (err) {

        console.error(
            'GSTR-1 report error:',
            err
        );

        res.status(500).json({

            message:
                'Failed to fetch GSTR-1 report',

            error:
                err.message

        });

    }

};


// =====================================================
// GSTR-3B SUMMARY
// =====================================================

exports.getGSTR3BSummary = async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales,

                COALESCE(
                    SUM(
                        grand_total * 18 / 118
                    ),
                    0
                ) AS total_gst,

                COALESCE(
                    SUM(
                        grand_total
                        -
                        (
                            grand_total * 18 / 118
                        )
                    ),
                    0
                ) AS taxable_value

            FROM invoices

        `);


        const report = result.rows[0];


        const gstAmount =
            Number(report.total_gst);


        const cgst =
            gstAmount / 2;


        const sgst =
            gstAmount / 2;


        res.json({

            message:
                'GSTR-3B summary fetched successfully',

            report: {

                total_invoices:
                    report.total_invoices,

                total_sales:
                    report.total_sales,

                taxable_value:
                    report.taxable_value,

                total_gst:
                    report.total_gst,

                cgst:
                    cgst.toFixed(2),

                sgst:
                    sgst.toFixed(2),

                igst:
                    '0.00'

            }

        });

    } catch (err) {

        console.error(
            'GSTR-3B report error:',
            err
        );

        res.status(500).json({

            message:
                'Failed to fetch GSTR-3B summary',

            error:
                err.message

        });

    }

};