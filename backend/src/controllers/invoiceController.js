const pool = require('../config/db');


// =====================================================
// GET INVOICES
// =====================================================
const getInvoices = async (req, res) => {
    try {
        const {
            search = '',
            fromDate = '',
            toDate = '',
            paymentStatus = '',
            invoiceStatus = '',
            invoiceType = ''
        } = req.query;

        let query = `
            SELECT
                id,
                invoice_number,
                invoice_date,
                due_date,
                business_name,
                invoice_type,
                amount,
                gst,
                total,
                payment_status,
                invoice_status
            FROM invoices
            WHERE 1 = 1
        `;

        const values = [];
        let index = 1;


        // =============================================
        // SEARCH
        // Invoice number OR business name
        // =============================================
        if (search.trim() !== '') {
            query += `
                AND (
                    invoice_number ILIKE $${index}
                    OR business_name ILIKE $${index}
                )
            `;

            values.push(`%${search.trim()}%`);
            index++;
        }


        // =============================================
        // FROM DATE
        // =============================================
        if (fromDate !== '') {
            query += `
                AND invoice_date >= $${index}::date
            `;

            values.push(fromDate);
            index++;
        }


        // =============================================
        // TO DATE
        // =============================================
        if (toDate !== '') {
            query += `
                AND invoice_date <= $${index}::date
            `;

            values.push(toDate);
            index++;
        }


        // =============================================
        // PAYMENT STATUS
        // Paid / Partial / Pending / Overdue
        // =============================================
        if (
            paymentStatus !== '' &&
            paymentStatus !== 'All payments'
        ) {
            query += `
                AND payment_status = $${index}
            `;

            values.push(paymentStatus);
            index++;
        }


        // =============================================
        // INVOICE STATUS
        // Issued / Draft / Cancelled
        // =============================================
        if (
            invoiceStatus !== '' &&
            invoiceStatus !== 'All statuses'
        ) {
            query += `
                AND invoice_status = $${index}
            `;

            values.push(invoiceStatus);
            index++;
        }


        // =============================================
        // INVOICE TYPE
        // Subscription / Add-on / Seats / Service
        // =============================================
        if (
            invoiceType !== '' &&
            invoiceType !== 'All types'
        ) {
            query += `
                AND invoice_type = $${index}
            `;

            values.push(invoiceType);
            index++;
        }


        // =============================================
        // ORDER
        // =============================================
        query += `
            ORDER BY invoice_date DESC, id DESC
        `;


        const result = await pool.query(query, values);


        // =============================================
        // OUTSTANDING
        // Pending / Partial / Overdue
        // =============================================
        let outstandingQuery = `
            SELECT
                COALESCE(SUM(total), 0) AS outstanding
            FROM invoices
            WHERE payment_status IN ('Pending', 'Partial', 'Overdue')
        `;

        const outstandingValues = [];
        let outstandingIndex = 1;


        if (search.trim() !== '') {
            outstandingQuery += `
                AND (
                    invoice_number ILIKE $${outstandingIndex}
                    OR business_name ILIKE $${outstandingIndex}
                )
            `;

            outstandingValues.push(`%${search.trim()}%`);
            outstandingIndex++;
        }


        if (fromDate !== '') {
            outstandingQuery += `
                AND invoice_date >= $${outstandingIndex}::date
            `;

            outstandingValues.push(fromDate);
            outstandingIndex++;
        }


        if (toDate !== '') {
            outstandingQuery += `
                AND invoice_date <= $${outstandingIndex}::date
            `;

            outstandingValues.push(toDate);
            outstandingIndex++;
        }


        if (
            invoiceStatus !== '' &&
            invoiceStatus !== 'All statuses'
        ) {
            outstandingQuery += `
                AND invoice_status = $${outstandingIndex}
            `;

            outstandingValues.push(invoiceStatus);
            outstandingIndex++;
        }


        if (
            invoiceType !== '' &&
            invoiceType !== 'All types'
        ) {
            outstandingQuery += `
                AND invoice_type = $${outstandingIndex}
            `;

            outstandingValues.push(invoiceType);
            outstandingIndex++;
        }


        const outstandingResult = await pool.query(
            outstandingQuery,
            outstandingValues
        );


        const outstanding =
            Number(outstandingResult.rows[0].outstanding || 0);


        res.json({
            success: true,

            count: result.rows.length,

            outstanding,

            invoices: result.rows
        });

    } catch (error) {
        console.error('Get invoices error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to fetch invoices',
            error: error.message
        });
    }
};


module.exports = {
    getInvoices
};