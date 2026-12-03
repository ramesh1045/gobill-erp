const pool = require("../config/db");

// ======================================================
// GET VENDORS PAGE
// ======================================================
const getUserVendors = async (req, res) => {
    try {
        const { customerId } = req.params;
        const { search = "", status = "All statuses" } = req.query;

        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: "Customer ID is required"
            });
        }

        // ------------------------------------------------
        // Customer details
        // ------------------------------------------------
        const customerQuery = `
            SELECT
                id,
                customer_name,
                customer_code
            FROM customers
            WHERE id = $1
            LIMIT 1
        `;

        const customerResult = await pool.query(
            customerQuery,
            [customerId]
        );

        if (customerResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        const customer = customerResult.rows[0];

        // ------------------------------------------------
        // Vendor filter
        // ------------------------------------------------
        const conditions = [
            "customer_id = $1"
        ];

        const values = [customerId];
        let parameterIndex = 2;

        if (search.trim() !== "") {
            conditions.push(`
                (
                    vendor_name ILIKE $${parameterIndex}
                    OR vendor_code ILIKE $${parameterIndex}
                    OR email ILIKE $${parameterIndex}
                    OR phone ILIKE $${parameterIndex}
                )
            `);

            values.push(`%${search.trim()}%`);
            parameterIndex++;
        }

        if (
            status === "Pending" ||
            status === "Clear"
        ) {
            conditions.push(
                `payment_status = $${parameterIndex}`
            );

            values.push(status);
            parameterIndex++;
        }

        const vendorQuery = `
            SELECT
                id,
                vendor_name,
                vendor_code,
                email,
                phone,
                orders_count,
                orders_amount,
                pending_payment,
                payment_status,
                delivery_status
            FROM customer_vendors
            WHERE ${conditions.join(" AND ")}
            ORDER BY id DESC
        `;

        const vendorResult = await pool.query(
            vendorQuery,
            values
        );

        // ------------------------------------------------
        // Summary
        // ------------------------------------------------
        const summaryQuery = `
            SELECT
                COUNT(*) AS vendors,

                COALESCE(
                    SUM(orders_count),
                    0
                ) AS purchase_orders,

                COALESCE(
                    SUM(pending_payment),
                    0
                ) AS pending_payments,

                COUNT(*) FILTER (
                    WHERE delivery_status <> 'Delivered'
                ) AS active_deliveries

            FROM customer_vendors
            WHERE customer_id = $1
        `;

        const summaryResult = await pool.query(
            summaryQuery,
            [customerId]
        );

        const summary = summaryResult.rows[0];

        return res.status(200).json({
            success: true,

            customer: {
                name: customer.customer_name,
                customerId: customer.customer_code
            },

            summary: {
                vendors: Number(summary.vendors || 0),
                purchaseOrders: Number(
                    summary.purchase_orders || 0
                ),
                pendingPayments: Number(
                    summary.pending_payments || 0
                ),
                activeDeliveries: Number(
                    summary.active_deliveries || 0
                )
            },

            filters: {
                search: search,
                status: status
            },

            vendors: vendorResult.rows.map(vendor => ({
                id: vendor.id,
                vendorName: vendor.vendor_name,
                vendorCode: vendor.vendor_code,
                email: vendor.email || "",
                phone: vendor.phone || "",
                orders: {
                    count: Number(vendor.orders_count || 0),
                    amount: Number(vendor.orders_amount || 0)
                },
                pendingPayment: Number(
                    vendor.pending_payment || 0
                ),
                paymentStatus: vendor.payment_status,
                deliveryStatus: vendor.delivery_status || ""
            })),

            total: vendorResult.rows.length
        });

    } catch (error) {
        console.error(
            "Get User Vendors Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to get vendors",
            error: error.message
        });
    }
};


// ======================================================
// EXPORT VENDORS
// ======================================================
const exportUserVendors = async (req, res) => {
    try {
        const { customerId } = req.params;
        const { search = "", status = "All statuses" } = req.query;

        if (!customerId) {
            return res.status(400).json({
                success: false,
                message: "Customer ID is required"
            });
        }

        const conditions = [
            "customer_id = $1"
        ];

        const values = [customerId];
        let parameterIndex = 2;

        if (search.trim() !== "") {
            conditions.push(`
                (
                    vendor_name ILIKE $${parameterIndex}
                    OR vendor_code ILIKE $${parameterIndex}
                    OR email ILIKE $${parameterIndex}
                    OR phone ILIKE $${parameterIndex}
                )
            `);

            values.push(`%${search.trim()}%`);
            parameterIndex++;
        }

        if (
            status === "Pending" ||
            status === "Clear"
        ) {
            conditions.push(
                `payment_status = $${parameterIndex}`
            );

            values.push(status);
        }

        const query = `
            SELECT
                vendor_name,
                vendor_code,
                email,
                phone,
                orders_count,
                orders_amount,
                pending_payment,
                payment_status,
                delivery_status
            FROM customer_vendors
            WHERE ${conditions.join(" AND ")}
            ORDER BY id DESC
        `;

        const result = await pool.query(
            query,
            values
        );

        let csv =
            "Vendor,Vendor Code,Email,Phone,Orders,Order Amount,Pending Payment,Payment Status,Delivery Status\n";

        result.rows.forEach(vendor => {
            csv += [
                vendor.vendor_name,
                vendor.vendor_code,
                vendor.email || "",
                vendor.phone || "",
                vendor.orders_count || 0,
                vendor.orders_amount || 0,
                vendor.pending_payment || 0,
                vendor.payment_status || "",
                vendor.delivery_status || ""
            ]
                .map(value =>
                    `"${String(value).replace(/"/g, '""')}"`
                )
                .join(",");

            csv += "\n";
        });

        res.setHeader(
            "Content-Type",
            "text/csv"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="vendors.csv"'
        );

        return res.status(200).send(csv);

    } catch (error) {
        console.error(
            "Export User Vendors Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to export vendors",
            error: error.message
        });
    }
};


module.exports = {
    getUserVendors,
    exportUserVendors
};