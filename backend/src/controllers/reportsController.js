const pool = require('../config/db');


// =====================================================
// SALES REPORT
// =====================================================

exports.getSalesReport = async (req, res) => {
    try {

        const {
            search,
            from_date,
            to_date,
            status
        } = req.query;

        let whereConditions = [];
        let values = [];


        // =================================================
        // FROM DATE
        // =================================================

        if (from_date) {

            values.push(from_date);

            whereConditions.push(
                `i.invoice_date >= $${values.length}::date`
            );
        }


        // =================================================
        // TO DATE
        // =================================================

        if (to_date) {

            values.push(to_date);

            whereConditions.push(
                `i.invoice_date <= $${values.length}::date`
            );
        }


        // =================================================
        // SEARCH
        // =================================================

        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    i.invoice_number ILIKE $${values.length}
                    OR i.business_name ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // STATUS
        // =================================================

        if (
            status &&
            status !== 'All status' &&
            status !== 'All'
        ) {

            values.push(status);

            whereConditions.push(
                `i.payment_status = $${values.length}`
            );
        }


        // =================================================
        // WHERE CLAUSE
        // =================================================

        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        // =================================================
        // GET SALES DATA
        // =================================================

        const result = await pool.query(
            `
            SELECT
                i.id,
                i.invoice_number,
                i.invoice_date,
                i.business_name,
                i.invoice_type,
                i.amount,
                i.gst,
                i.total,
                i.payment_status,
                i.invoice_status

            FROM invoices i

            ${whereClause}

            ORDER BY
                i.invoice_date DESC,
                i.id DESC
            `,
            values
        );


        const invoices = result.rows;


        // =================================================
        // SUMMARY
        // =================================================

        const invoiceCount = invoices.length;

        const totalSales = invoices.reduce(
            (sum, invoice) =>
                sum + Number(invoice.total || 0),
            0
        );

        const gstCollected = invoices.reduce(
            (sum, invoice) =>
                sum + Number(invoice.gst || 0),
            0
        );


        // =================================================
        // TOTAL BREAKDOWN
        // =================================================

        const totalBreakdown = invoices.map(invoice => ({

            invoiceNo:
                invoice.invoice_number,

            shortInvoiceNo:
                String(invoice.invoice_number || '')
                    .replace(/^SI-2026-/, ''),

            total:
                Number(invoice.total || 0),

            date:
                invoice.invoice_date

        }));


        // =================================================
        // SALES REPORT TABLE
        // =================================================

        const salesReport = invoices.map(invoice => ({

            invoiceNo:
                invoice.invoice_number,

            date:
                invoice.invoice_date,

            customer:
                invoice.business_name,

            taxable:
                Number(invoice.amount || 0),

            gst:
                Number(invoice.gst || 0),

            total:
                Number(invoice.total || 0),

            status:
                invoice.payment_status

        }));


        // =================================================
        // RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            report: 'Sales Report',

            filters: {

                search:
                    search || '',

                from_date:
                    from_date || null,

                to_date:
                    to_date || null,

                status:
                    status || 'All status'

            },

            summary: {

                invoices:
                    invoiceCount,

                totalSales:
                    totalSales,

                gstCollected:
                    gstCollected

            },

            totalBreakdown:
                totalBreakdown,

            salesReport:
                salesReport

        });

    } catch (error) {

        console.error(
            'Sales Report Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch sales report',

            error:
                error.message

        });
    }
};



// =====================================================
// SALES REPORT EXPORT
// =====================================================

exports.exportSalesReport = async (req, res) => {

    try {

        const {
            search,
            from_date,
            to_date,
            status
        } = req.query;


        let whereConditions = [];
        let values = [];


        // =================================================
        // FROM DATE
        // =================================================

        if (from_date) {

            values.push(from_date);

            whereConditions.push(
                `i.invoice_date >= $${values.length}::date`
            );
        }


        // =================================================
        // TO DATE
        // =================================================

        if (to_date) {

            values.push(to_date);

            whereConditions.push(
                `i.invoice_date <= $${values.length}::date`
            );
        }


        // =================================================
        // SEARCH
        // =================================================

        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    i.invoice_number ILIKE $${values.length}
                    OR i.business_name ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // STATUS
        // =================================================

        if (
            status &&
            status !== 'All status' &&
            status !== 'All'
        ) {

            values.push(status);

            whereConditions.push(
                `i.payment_status = $${values.length}`
            );
        }


        // =================================================
        // WHERE
        // =================================================

        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        // =================================================
        // GET DATA
        // =================================================

        const result = await pool.query(
            `
            SELECT
                i.invoice_number,
                i.invoice_date,
                i.business_name,
                i.amount,
                i.gst,
                i.total,
                i.payment_status

            FROM invoices i

            ${whereClause}

            ORDER BY
                i.invoice_date DESC,
                i.id DESC
            `,
            values
        );


        // =================================================
        // CSV
        // =================================================

        let csv =
            'Invoice No,Date,Customer,Taxable,GST,Total,Status\n';


        for (const invoice of result.rows) {

            const customer =
                String(invoice.business_name || '')
                    .replace(/"/g, '""');

            csv +=
                `"${invoice.invoice_number || ''}",` +
                `"${invoice.invoice_date || ''}",` +
                `"${customer}",` +
                `${Number(invoice.amount || 0)},` +
                `${Number(invoice.gst || 0)},` +
                `${Number(invoice.total || 0)},` +
                `"${invoice.payment_status || ''}"\n`;
        }


        // =================================================
        // FILE NAME
        // =================================================

        const fileName =
            `Sales_Report_${new Date()
                .toISOString()
                .slice(0, 10)}.csv`;


        // =================================================
        // RESPONSE HEADERS
        // =================================================

        res.setHeader(
            'Content-Type',
            'text/csv; charset=utf-8'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${fileName}"`
        );


        return res.status(200).send(csv);


    } catch (error) {

        console.error(
            'Sales Report Export Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to export sales report',

            error:
                error.message

        });
    }
};



// =====================================================
// PURCHASE REPORT
// =====================================================

exports.getPurchaseReport = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            status = 'All status'
        } = req.query;


        let whereConditions = [];
        let values = [];


        // =================================================
        // FROM DATE
        // =================================================

        if (from_date) {

            values.push(from_date);

            whereConditions.push(
                `p.purchase_date >= $${values.length}::date`
            );
        }


        // =================================================
        // TO DATE
        // =================================================

        if (to_date) {

            values.push(to_date);

            whereConditions.push(
                `p.purchase_date <= $${values.length}::date`
            );
        }


        // =================================================
        // STATUS
        // =================================================

        if (
            status &&
            status !== 'All status' &&
            status !== 'All'
        ) {

            values.push(status);

            whereConditions.push(
                `LOWER(p.status) = LOWER($${values.length})`
            );
        }


        // =================================================
        // SEARCH
        // =================================================

        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    p.bill_number ILIKE $${values.length}
                    OR p.supplier ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // WHERE CLAUSE
        // =================================================

        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        // =================================================
        // PURCHASE DATA
        // =================================================

        const dataResult = await pool.query(
            `
            SELECT
                p.id,
                p.bill_number,
                p.purchase_date,
                p.supplier,
                p.taxable,
                p.gst,
                p.total,
                p.status

            FROM purchases p

            ${whereClause}

            ORDER BY
                p.purchase_date DESC,
                p.id DESC
            `,
            values
        );


        // =================================================
        // SUMMARY
        // =================================================

        const summaryResult = await pool.query(
            `
            SELECT
                COUNT(*) AS bills,

                COALESCE(
                    SUM(p.total),
                    0
                ) AS total_purchase,

                COALESCE(
                    SUM(p.gst),
                    0
                ) AS input_gst

            FROM purchases p

            ${whereClause}
            `,
            values
        );


        const summary =
            summaryResult.rows[0];


        // =================================================
        // PURCHASE REPORT TABLE
        // =================================================

        const purchaseReport =
            dataResult.rows.map(purchase => ({

                billNo:
                    purchase.bill_number,

                date:
                    purchase.purchase_date,

                supplier:
                    purchase.supplier,

                taxable:
                    Number(purchase.taxable || 0),

                gst:
                    Number(purchase.gst || 0),

                total:
                    Number(purchase.total || 0),

                status:
                    purchase.status

            }));


        // =================================================
        // RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            report:
                'Purchase Report',

            filters: {

                search:
                    search || '',

                from_date:
                    from_date || null,

                to_date:
                    to_date || null,

                status:
                    status || 'All status'

            },

            summary: {

                bills:
                    Number(summary.bills || 0),

                totalPurchase:
                    Number(summary.total_purchase || 0),

                inputGST:
                    Number(summary.input_gst || 0)

            },

            purchaseReport:
                purchaseReport

        });


    } catch (error) {

        console.error(
            'Purchase Report Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch purchase report',

            error:
                error.message

        });
    }
};

// =====================================================
// PURCHASE REPORT EXPORT
// =====================================================

exports.exportPurchaseReport = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            status = 'All status'
        } = req.query;


        let whereConditions = [];
        let values = [];


        // =================================================
        // FROM DATE
        // =================================================

        if (from_date) {

            values.push(from_date);

            whereConditions.push(
                `p.purchase_date >= $${values.length}::date`
            );
        }


        // =================================================
        // TO DATE
        // =================================================

        if (to_date) {

            values.push(to_date);

            whereConditions.push(
                `p.purchase_date <= $${values.length}::date`
            );
        }


        // =================================================
        // STATUS
        // =================================================

        if (
            status &&
            status !== 'All status' &&
            status !== 'All'
        ) {

            values.push(status);

            whereConditions.push(
                `LOWER(p.status) = LOWER($${values.length})`
            );
        }


        // =================================================
        // SEARCH
        // =================================================

        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    p.bill_number ILIKE $${values.length}
                    OR p.supplier ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // WHERE CLAUSE
        // =================================================

        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        // =================================================
        // GET PURCHASE DATA
        // =================================================

        const result = await pool.query(
            `
            SELECT
                p.bill_number,
                p.purchase_date,
                p.supplier,
                p.taxable,
                p.gst,
                p.total,
                p.status

            FROM purchases p

            ${whereClause}

            ORDER BY
                p.purchase_date DESC,
                p.id DESC
            `,
            values
        );


        // =================================================
        // CSV HEADER
        // =================================================

        let csv =
            'Bill No,Date,Supplier,Taxable,GST,Total,Status\n';


        // =================================================
        // CSV ROWS
        // =================================================

        for (const purchase of result.rows) {

            const supplier =
                String(purchase.supplier || '')
                    .replace(/"/g, '""');


            csv +=
                `"${purchase.bill_number || ''}",` +
                `"${purchase.purchase_date || ''}",` +
                `"${supplier}",` +
                `${Number(purchase.taxable || 0)},` +
                `${Number(purchase.gst || 0)},` +
                `${Number(purchase.total || 0)},` +
                `"${purchase.status || ''}"\n`;
        }


        // =================================================
        // FILE NAME
        // =================================================

        const fileName =
            `Purchase_Report_${new Date()
                .toISOString()
                .slice(0, 10)}.csv`;


        // =================================================
        // RESPONSE HEADERS
        // =================================================

        res.setHeader(
            'Content-Type',
            'text/csv; charset=utf-8'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${fileName}"`
        );


        return res.status(200).send(csv);


    } catch (error) {

        console.error(
            'Purchase Report Export Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to export purchase report',

            error:
                error.message

        });
    }
};

// =====================================================
// STOCK REPORT
// =====================================================

exports.getStockReport = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            status = 'All status'
        } = req.query;


        let whereConditions = [];
        let values = [];


        // =================================================
        // FROM DATE
        // =================================================

        if (from_date) {

            values.push(from_date);

            whereConditions.push(
                `s.stock_date >= $${values.length}::date`
            );
        }


        // =================================================
        // TO DATE
        // =================================================

        if (to_date) {

            values.push(to_date);

            whereConditions.push(
                `s.stock_date <= $${values.length}::date`
            );
        }


        // =================================================
        // SEARCH
        // =================================================

        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    s.item_name ILIKE $${values.length}
                    OR s.sku ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // STATUS FILTER
        //
        // All status
        // In Stock
        // Low Stock
        // Out of Stock
        // =================================================

        if (
            status &&
            status !== 'All status' &&
            status !== 'All'
        ) {

            if (status === 'In Stock') {

                whereConditions.push(
                    `s.in_stock > s.reorder`
                );

            } else if (status === 'Low Stock') {

                whereConditions.push(`
                    s.in_stock > 0
                    AND s.in_stock <= s.reorder
                `);

            } else if (status === 'Out of Stock') {

                whereConditions.push(
                    `s.in_stock = 0`
                );
            }
        }


        // =================================================
        // WHERE CLAUSE
        // =================================================

        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        // =================================================
        // STOCK DATA
        // =================================================

        const result = await pool.query(
            `
            SELECT
                s.id,
                s.item_name,
                s.sku,
                s.in_stock,
                s.reorder,
                s.rate,
                s.status,
                s.stock_date,

                (
                    s.in_stock * s.rate
                ) AS value,

                CASE

                    WHEN s.in_stock = 0
                        THEN 'Out of Stock'

                    WHEN s.in_stock <= s.reorder
                        THEN 'Low Stock'

                    ELSE 'In Stock'

                END AS stock_status

            FROM stock_items s

            ${whereClause}

            ORDER BY
                s.item_name ASC,
                s.id DESC
            `,
            values
        );


        // =================================================
        // ITEMS
        // =================================================

        const items =
            result.rows.length;


        // =================================================
        // STOCK VALUE
        // =================================================

        const stockValue =
            result.rows.reduce(
                (sum, item) =>
                    sum +
                    (
                        Number(item.in_stock || 0) *
                        Number(item.rate || 0)
                    ),
                0
            );


        // =================================================
        // NEED REORDER
        // =================================================

        const needReorder =
            result.rows.filter(
                item =>
                    Number(item.in_stock || 0) <=
                    Number(item.reorder || 0)
            ).length;


        // =================================================
        // VALUE BREAKDOWN
        // =================================================

        const valueBreakdown =
            result.rows.map(item => ({

                item:
                    item.item_name,

                sku:
                    item.sku,

                value:
                    Number(
                        item.value || 0
                    )

            }));


        // =================================================
        // STOCK REPORT
        // =================================================

        const stockReport =
            result.rows.map(item => ({

                item:
                    item.item_name,

                sku:
                    item.sku,

                inStock:
                    Number(
                        item.in_stock || 0
                    ),

                reorder:
                    Number(
                        item.reorder || 0
                    ),

                rate:
                    Number(
                        item.rate || 0
                    ),

                value:
                    Number(
                        item.value || 0
                    ),

                status:
                    item.status,

                stockStatus:
                    item.stock_status

            }));


        // =================================================
        // RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            report:
                'Stock Report',

            filters: {

                search:
                    search || '',

                from_date:
                    from_date || null,

                to_date:
                    to_date || null,

                status:
                    status || 'All status'

            },

            summary: {

                items:
                    items,

                stockValue:
                    stockValue,

                needReorder:
                    needReorder

            },

            valueBreakdown:
                valueBreakdown,

            stockReport:
                stockReport

        });


    } catch (error) {

        console.error(
            'Stock Report Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch stock report',

            error:
                error.message

        });
    }
};


// =====================================================
// STOCK REPORT SUMMARY
// =====================================================

exports.getStockSummary = async (req, res) => {
    try {

        const {
            search = '',
            from_date,
            to_date,
            status = 'All status'
        } = req.query;

        let whereConditions = [];
        let values = [];


        // FROM DATE
        if (from_date) {
            values.push(from_date);

            whereConditions.push(
                `s.stock_date >= $${values.length}::date`
            );
        }


        // TO DATE
        if (to_date) {
            values.push(to_date);

            whereConditions.push(
                `s.stock_date <= $${values.length}::date`
            );
        }


        // SEARCH
        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    s.item_name ILIKE $${values.length}
                    OR s.sku ILIKE $${values.length}
                )
            `);
        }


        // STATUS DROPDOWN
        if (status && status !== 'All status' && status !== 'All') {

            if (status === 'In Stock') {

                whereConditions.push(
                    `s.in_stock > s.reorder`
                );

            } else if (status === 'Low Stock') {

                whereConditions.push(`
                    s.in_stock > 0
                    AND s.in_stock <= s.reorder
                `);

            } else if (status === 'Out of Stock') {

                whereConditions.push(
                    `s.in_stock = 0`
                );
            }
        }


        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        const result = await pool.query(
            `
            SELECT
                COUNT(*) AS items,

                COALESCE(
                    SUM(s.in_stock * s.rate),
                    0
                ) AS stock_value,

                COUNT(
                    CASE
                        WHEN s.in_stock <= s.reorder
                        THEN 1
                    END
                ) AS need_reorder

            FROM stock_items s

            ${whereClause}
            `,
            values
        );


        const summary = result.rows[0];


        return res.status(200).json({

            success: true,

            summary: {

                items:
                    Number(summary.items || 0),

                stockValue:
                    Number(summary.stock_value || 0),

                needReorder:
                    Number(summary.need_reorder || 0)

            }

        });

    } catch (error) {

        console.error(
            'Stock Summary Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch stock summary',

            error:
                error.message

        });
    }
};


// =====================================================
// STOCK REPORT LIST
// =====================================================

exports.getStockList = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            status = 'All status'
        } = req.query;


        let whereConditions = [];
        let values = [];


        // FROM DATE
        if (from_date) {

            values.push(from_date);

            whereConditions.push(
                `s.stock_date >= $${values.length}::date`
            );
        }


        // TO DATE
        if (to_date) {

            values.push(to_date);

            whereConditions.push(
                `s.stock_date <= $${values.length}::date`
            );
        }


        // SEARCH
        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    s.item_name ILIKE $${values.length}
                    OR s.sku ILIKE $${values.length}
                )
            `);
        }


        // STATUS DROPDOWN
        if (status && status !== 'All status' && status !== 'All') {

            if (status === 'In Stock') {

                whereConditions.push(
                    `s.in_stock > s.reorder`
                );

            } else if (status === 'Low Stock') {

                whereConditions.push(`
                    s.in_stock > 0
                    AND s.in_stock <= s.reorder
                `);

            } else if (status === 'Out of Stock') {

                whereConditions.push(
                    `s.in_stock = 0`
                );
            }
        }


        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        const result = await pool.query(
            `
            SELECT

                s.id,

                s.item_name,

                s.sku,

                s.in_stock,

                s.reorder,

                s.rate,

                (
                    s.in_stock * s.rate
                ) AS value,

                s.status,

                CASE

                    WHEN s.in_stock = 0
                        THEN 'Out of Stock'

                    WHEN s.in_stock <= s.reorder
                        THEN 'Low Stock'

                    ELSE 'In Stock'

                END AS stock_status

            FROM stock_items s

            ${whereClause}

            ORDER BY
                s.id DESC
            `,
            values
        );


        const stockList = result.rows.map(item => ({

            item:
                item.item_name,

            sku:
                item.sku,

            inStock:
                Number(item.in_stock || 0),

            reorder:
                Number(item.reorder || 0),

            rate:
                Number(item.rate || 0),

            value:
                Number(item.value || 0),

            status:
                item.status,

            stockStatus:
                item.stock_status

        }));


        return res.status(200).json({

            success: true,

            list:
                stockList

        });

    } catch (error) {

        console.error(
            'Stock List Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch stock list',

            error:
                error.message

        });
    }
};

// =====================================================
// STOCK REPORT EXPORT
// =====================================================

exports.exportStockReport = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            status = 'All status'
        } = req.query;


        let whereConditions = [];
        let values = [];


        // =================================================
        // FROM DATE
        // =================================================

        if (from_date) {

            values.push(from_date);

            whereConditions.push(
                `s.stock_date >= $${values.length}::date`
            );
        }


        // =================================================
        // TO DATE
        // =================================================

        if (to_date) {

            values.push(to_date);

            whereConditions.push(
                `s.stock_date <= $${values.length}::date`
            );
        }


        // =================================================
        // SEARCH
        // =================================================

        if (search && search.trim() !== '') {

            values.push(`%${search.trim()}%`);

            whereConditions.push(`
                (
                    s.item_name ILIKE $${values.length}
                    OR s.sku ILIKE $${values.length}
                )
            `);
        }


        // =================================================
        // STATUS
        // =================================================

        if (
            status &&
            status !== 'All status' &&
            status !== 'All'
        ) {

            if (status === 'In Stock') {

                whereConditions.push(
                    `s.in_stock > s.reorder`
                );

            } else if (status === 'Low Stock') {

                whereConditions.push(`
                    s.in_stock > 0
                    AND s.in_stock <= s.reorder
                `);

            } else if (status === 'Out of Stock') {

                whereConditions.push(
                    `s.in_stock = 0`
                );
            }
        }


        // =================================================
        // WHERE CLAUSE
        // =================================================

        const whereClause =
            whereConditions.length > 0
                ? `WHERE ${whereConditions.join(' AND ')}`
                : '';


        // =================================================
        // GET STOCK DATA
        // =================================================

        const result = await pool.query(
            `
            SELECT
                s.item_name,
                s.sku,
                s.in_stock,
                s.reorder,
                s.rate,
                (
                    s.in_stock * s.rate
                ) AS value,
                s.status

            FROM stock_items s

            ${whereClause}

            ORDER BY
                s.item_name ASC,
                s.id DESC
            `,
            values
        );


        // =================================================
        // CSV HEADER
        // =================================================

        let csv =
            'Item,SKU,In Stock,Reorder,Rate,Value,Status\n';


        // =================================================
        // CSV ROWS
        // =================================================

        for (const item of result.rows) {

            const itemName =
                String(item.item_name || '')
                    .replace(/"/g, '""');


            const sku =
                String(item.sku || '')
                    .replace(/"/g, '""');


            const value =
                Number(item.value || 0);


            csv +=
                `"${itemName}",` +
                `"${sku}",` +
                `${Number(item.in_stock || 0)},` +
                `${Number(item.reorder || 0)},` +
                `${Number(item.rate || 0)},` +
                `${value},` +
                `"${item.status || ''}"\n`;
        }


        // =================================================
        // FILE NAME
        // =================================================

        const fileName =
            `Stock_Report_${new Date()
                .toISOString()
                .slice(0, 10)}.csv`;


        // =================================================
        // HEADERS
        // =================================================

        res.setHeader(
            'Content-Type',
            'text/csv; charset=utf-8'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${fileName}"`
        );


        return res.status(200).send(csv);


    } catch (error) {

        console.error(
            'Stock Report Export Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to export stock report',

            error:
                error.message

        });
    }
};


// =====================================================
// GST REPORT - SUMMARY
// =====================================================

exports.getGSTSummary = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            filter = 'All'
        } = req.query;


        const fromDate =
            from_date || '2000-01-01';

        const toDate =
            to_date || '2099-12-31';


        // =================================================
        // SEARCH CONDITION
        // =================================================

        let searchCondition = '';
        let values = [fromDate, toDate];
        // $3 is only referenced when a search term is given.
        if (search.trim() !== '') values.push(search.trim());


        if (search.trim() !== '') {

            searchCondition = `
                AND (
                    i.invoice_number ILIKE '%' || $3 || '%'
                    OR i.business_name ILIKE '%' || $3 || '%'
                )
            `;
        }


        // =================================================
        // SUMMARY QUERY
        // =================================================

        const result = await pool.query(
            `
            SELECT

                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'sale',
                                'sales',
                                'sales invoice'
                            )
                            THEN COALESCE(i.gst, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS output_gst,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'purchase',
                                'purchases',
                                'purchase invoice'
                            )
                            THEN COALESCE(i.gst, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS input_gst


            FROM invoices i


            WHERE
                i.invoice_date >= $1::date
                AND i.invoice_date <= $2::date

                ${searchCondition}
            `,
            values
        );


        const row = result.rows[0];


        const outputGST =
            Number(row.output_gst || 0);


        const inputGST =
            Number(row.input_gst || 0);


        // =================================================
        // NET PAYABLE
        // =================================================

        const netPayable =
            Math.max(
                outputGST - inputGST,
                0
            );


        return res.status(200).json({

            success: true,

            report:
                'GST Report',

            filters: {

                search:
                    search || '',

                from_date:
                    from_date || null,

                to_date:
                    to_date || null,

                filter:
                    filter || 'All'

            },

            summary: {

                outputGST:
                    outputGST,

                inputGST:
                    inputGST,

                netPayable:
                    netPayable

            }

        });


    } catch (error) {

        console.error(
            'GST Summary Error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch GST summary',

            error:
                error.message

        });

    }
};



// =====================================================
// GST REPORT - LIST
// =====================================================

exports.getGSTList = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            filter = 'All'
        } = req.query;


        const fromDate =
            from_date || '2000-01-01';


        const toDate =
            to_date || '2099-12-31';


        // =================================================
        // SEARCH
        // =================================================

        let searchCondition = '';

        const values = [fromDate, toDate];
        // $3 is only referenced when a search term is given.
        if (search.trim() !== '') values.push(search.trim());


        if (search.trim() !== '') {

            searchCondition = `
                AND (
                    i.invoice_number ILIKE '%' || $3 || '%'
                    OR i.business_name ILIKE '%' || $3 || '%'
                )
            `;
        }


        // =================================================
        // MONTHLY GST DATA
        // =================================================

        const result = await pool.query(
            `
            SELECT

                DATE_TRUNC(
                    'month',
                    i.invoice_date
                ) AS month,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'sale',
                                'sales',
                                'sales invoice'
                            )
                            THEN COALESCE(i.amount, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS taxable_sales,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'sale',
                                'sales',
                                'sales invoice'
                            )
                            THEN COALESCE(i.gst, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS output_gst,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'purchase',
                                'purchases',
                                'purchase invoice'
                            )
                            THEN COALESCE(i.amount, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS taxable_purchase,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'purchase',
                                'purchases',
                                'purchase invoice'
                            )
                            THEN COALESCE(i.gst, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS input_gst


            FROM invoices i


            WHERE

                i.invoice_date >= $1::date

                AND i.invoice_date <= $2::date

                ${searchCondition}


            GROUP BY
                DATE_TRUNC(
                    'month',
                    i.invoice_date
                )


            ORDER BY
                month DESC
            `,
            values
        );


        // =================================================
        // FILTER
        // =================================================

        let rows = result.rows;


        if (
            filter &&
            filter !== 'All'
        ) {

            if (filter === 'Output GST') {

                rows =
                    rows.filter(
                        row =>
                            Number(
                                row.output_gst
                            ) > 0
                    );


            } else if (filter === 'Input GST') {

                rows =
                    rows.filter(
                        row =>
                            Number(
                                row.input_gst
                            ) > 0
                    );


            } else if (filter === 'Net Payable') {

                rows =
                    rows.filter(
                        row =>
                            (
                                Number(
                                    row.output_gst
                                )
                                -
                                Number(
                                    row.input_gst
                                )
                            ) > 0
                    );
            }
        }


        // =================================================
        // FORMAT LIST
        // =================================================

        const list =
            rows.map(row => {

                const outputGST =
                    Number(
                        row.output_gst || 0
                    );


                const inputGST =
                    Number(
                        row.input_gst || 0
                    );


                const netPayable =
                    Math.max(
                        outputGST - inputGST,
                        0
                    );


                return {

                    period:
                        new Date(
                            row.month
                        ).toLocaleDateString(
                            'en-US',
                            {
                                month: 'short',
                                year: 'numeric'
                            }
                        ),


                    taxableSales:
                        Number(
                            row.taxable_sales || 0
                        ),


                    outputGST:
                        outputGST,


                    taxablePurchase:
                        Number(
                            row.taxable_purchase || 0
                        ),


                    inputGST:
                        inputGST,


                    netPayable:
                        netPayable

                };

            });


        // =================================================
        // TOTALS
        // =================================================

        const totalTaxableSales =
            list.reduce(
                (sum, row) =>
                    sum +
                    row.taxableSales,
                0
            );


        const totalOutputGST =
            list.reduce(
                (sum, row) =>
                    sum +
                    row.outputGST,
                0
            );


        const totalTaxablePurchase =
            list.reduce(
                (sum, row) =>
                    sum +
                    row.taxablePurchase,
                0
            );


        const totalInputGST =
            list.reduce(
                (sum, row) =>
                    sum +
                    row.inputGST,
                0
            );


        // IMPORTANT:
        // Screenshot total is based on
        // monthly Net Payable values.

        const totalNetPayable =
            list.reduce(
                (sum, row) =>
                    sum +
                    row.netPayable,
                0
            );


        return res.status(200).json({

            success: true,

            report:
                'GST Report',

            filters: {

                search:
                    search || '',

                from_date:
                    from_date || null,

                to_date:
                    to_date || null,

                filter:
                    filter || 'All'

            },


            list:
                list,


            totals: {

                periods:
                    list.length,

                taxableSales:
                    totalTaxableSales,

                outputGST:
                    totalOutputGST,

                taxablePurchase:
                    totalTaxablePurchase,

                inputGST:
                    totalInputGST,

                netPayable:
                    totalNetPayable

            }

        });


    } catch (error) {

        console.error(
            'GST List Error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch GST list',

            error:
                error.message

        });

    }
};



// =====================================================
// GST REPORT - EXPORT
// =====================================================

exports.exportGSTReport = async (req, res) => {

    try {

        const {
            search = '',
            from_date,
            to_date,
            filter = 'All'
        } = req.query;


        const fromDate =
            from_date || '2000-01-01';


        const toDate =
            to_date || '2099-12-31';


        let searchCondition = '';

        const values = [fromDate, toDate];
        // $3 is only referenced when a search term is given.
        if (search.trim() !== '') values.push(search.trim());


        // =================================================
        // SEARCH
        // =================================================

        if (search.trim() !== '') {

            searchCondition = `
                AND (
                    i.invoice_number ILIKE '%' || $3 || '%'
                    OR i.business_name ILIKE '%' || $3 || '%'
                )
            `;
        }


        // =================================================
        // GET MONTHLY DATA
        // =================================================

        const result = await pool.query(
            `
            SELECT

                DATE_TRUNC(
                    'month',
                    i.invoice_date
                ) AS month,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'sale',
                                'sales',
                                'sales invoice'
                            )
                            THEN COALESCE(i.amount, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS taxable_sales,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'sale',
                                'sales',
                                'sales invoice'
                            )
                            THEN COALESCE(i.gst, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS output_gst,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'purchase',
                                'purchases',
                                'purchase invoice'
                            )
                            THEN COALESCE(i.amount, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS taxable_purchase,


                COALESCE(
                    SUM(
                        CASE
                            WHEN LOWER(
                                COALESCE(i.invoice_type, '')
                            ) IN (
                                'purchase',
                                'purchases',
                                'purchase invoice'
                            )
                            THEN COALESCE(i.gst, 0)

                            ELSE 0
                        END
                    ),
                    0
                ) AS input_gst


            FROM invoices i


            WHERE

                i.invoice_date >= $1::date

                AND i.invoice_date <= $2::date

                ${searchCondition}


            GROUP BY
                DATE_TRUNC(
                    'month',
                    i.invoice_date
                )


            ORDER BY
                month DESC
            `,
            values
        );


        let rows = result.rows;


        // =================================================
        // FILTER
        // =================================================

        if (
            filter &&
            filter !== 'All'
        ) {

            if (filter === 'Output GST') {

                rows =
                    rows.filter(
                        row =>
                            Number(
                                row.output_gst
                            ) > 0
                    );


            } else if (filter === 'Input GST') {

                rows =
                    rows.filter(
                        row =>
                            Number(
                                row.input_gst
                            ) > 0
                    );


            } else if (filter === 'Net Payable') {

                rows =
                    rows.filter(
                        row =>
                            (
                                Number(
                                    row.output_gst
                                )
                                -
                                Number(
                                    row.input_gst
                                )
                            ) > 0
                    );
            }
        }


        // =================================================
        // CSV
        // =================================================

        let csv =
            'Period,Taxable Sales,Output GST,Taxable Purchase,Input GST,Net Payable\n';


        for (const row of rows) {

            const period =
                new Date(
                    row.month
                ).toLocaleDateString(
                    'en-US',
                    {
                        month: 'short',
                        year: 'numeric'
                    }
                );


            const outputGST =
                Number(
                    row.output_gst || 0
                );


            const inputGST =
                Number(
                    row.input_gst || 0
                );


            const netPayable =
                Math.max(
                    outputGST - inputGST,
                    0
                );


            csv +=
                `"${period}",` +
                `${Number(row.taxable_sales || 0)},` +
                `${outputGST},` +
                `${Number(row.taxable_purchase || 0)},` +
                `${inputGST},` +
                `${netPayable}\n`;
        }


        // =================================================
        // FILE NAME
        // =================================================

        const fileName =
            `GST_Report_${new Date()
                .toISOString()
                .slice(0, 10)}.csv`;


        // =================================================
        // RESPONSE
        // =================================================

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
            'GST Export Error:',
            error
        );


        return res.status(500).json({

            success: false,

            message:
                'Failed to export GST report',

            error:
                error.message

        });

    }
};