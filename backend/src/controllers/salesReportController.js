const pool = require('../config/db');


// =====================================================
// DAILY SALES REPORT
// =====================================================

exports.getDailySalesReport = async (req, res) => {

    try {

        const result = await pool.query(`
            
            SELECT
                DATE(created_at) AS sale_date,

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales

            FROM invoices

            GROUP BY DATE(created_at)

            ORDER BY sale_date DESC

        `);


        res.status(200).json({

            message: 'Daily sales report fetched successfully',

            data: result.rows

        });

    } catch (error) {

        console.error(
            'Daily sales report error:',
            error
        );


        res.status(500).json({

            message: 'Failed to fetch daily sales report',

            error: error.message

        });

    }

};


// =====================================================
// MONTHLY SALES REPORT
// =====================================================

exports.getMonthlySalesReport = async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT
                TO_CHAR(
                    DATE_TRUNC(
                        'month',
                        created_at
                    ),
                    'YYYY-MM'
                ) AS sale_month,

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales

            FROM invoices

            GROUP BY
                DATE_TRUNC(
                    'month',
                    created_at
                )

            ORDER BY
                DATE_TRUNC(
                    'month',
                    created_at
                ) DESC

        `);


        res.status(200).json({

            message: 'Monthly sales report fetched successfully',

            data: result.rows

        });

    } catch (error) {

        console.error(
            'Monthly sales report error:',
            error
        );


        res.status(500).json({

            message: 'Failed to fetch monthly sales report',

            error: error.message

        });

    }

};


// =====================================================
// YEARLY SALES REPORT
// =====================================================

exports.getYearlySalesReport = async (req, res) => {

    try {

        const result = await pool.query(`

            SELECT
                EXTRACT(
                    YEAR FROM created_at
                ) AS sale_year,

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales

            FROM invoices

            GROUP BY
                EXTRACT(
                    YEAR FROM created_at
                )

            ORDER BY
                sale_year DESC

        `);


        res.status(200).json({

            message: 'Yearly sales report fetched successfully',

            data: result.rows

        });

    } catch (error) {

        console.error(
            'Yearly sales report error:',
            error
        );


        res.status(500).json({

            message: 'Failed to fetch yearly sales report',

            error: error.message

        });

    }

};


// =====================================================
// SALES SUMMARY
// TODAY + THIS MONTH + THIS YEAR + OVERALL
// =====================================================

exports.getSalesSummary = async (req, res) => {

    try {

        // ---------------------------------------------
        // TODAY SALES
        // ---------------------------------------------

        const todayResult = await pool.query(`

            SELECT

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales

            FROM invoices

            WHERE DATE(created_at) = CURRENT_DATE

        `);


        // ---------------------------------------------
        // CURRENT MONTH SALES
        // ---------------------------------------------

        const monthlyResult = await pool.query(`

            SELECT

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales

            FROM invoices

            WHERE
                DATE_TRUNC(
                    'month',
                    created_at
                )
                =
                DATE_TRUNC(
                    'month',
                    CURRENT_DATE
                )

        `);


        // ---------------------------------------------
        // CURRENT YEAR SALES
        // ---------------------------------------------

        const yearlyResult = await pool.query(`

            SELECT

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales

            FROM invoices

            WHERE
                EXTRACT(
                    YEAR FROM created_at
                )
                =
                EXTRACT(
                    YEAR FROM CURRENT_DATE
                )

        `);


        // ---------------------------------------------
        // OVERALL SALES
        // ---------------------------------------------

        const overallResult = await pool.query(`

            SELECT

                COUNT(*) AS total_invoices,

                COALESCE(
                    SUM(grand_total),
                    0
                ) AS total_sales

            FROM invoices

        `);


        res.status(200).json({

            message: 'Sales summary fetched successfully',

            today: todayResult.rows[0],

            this_month: monthlyResult.rows[0],

            this_year: yearlyResult.rows[0],

            overall: overallResult.rows[0]

        });

    } catch (error) {

        console.error(
            'Sales summary error:',
            error
        );


        res.status(500).json({

            message: 'Failed to fetch sales summary',

            error: error.message

        });

    }

};