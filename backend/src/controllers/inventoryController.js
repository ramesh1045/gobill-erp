const pool = require('../config/db');


// =====================================================
// HELPER - STATUS
// =====================================================

const getStockStatus = (quantity, reorderLevel) => {

    quantity = Number(quantity || 0);
    reorderLevel = Number(reorderLevel || 0);

    if (quantity <= 0) {
        return 'Out of Stock';
    }

    if (quantity <= reorderLevel) {
        return 'Low Stock';
    }

    return 'In Stock';
};


// =====================================================
// HELPER - BARCODE
// =====================================================

const generateBarcode = async () => {

    let barcode;
    let exists = true;

    while (exists) {

        barcode =
            'GB' +
            Date.now().toString().slice(-8) +
            Math.floor(100 + Math.random() * 900);

        const result = await pool.query(
            `
            SELECT id
            FROM inventory_stock
            WHERE barcode = $1
            LIMIT 1
            `,
            [barcode]
        );

        exists = result.rows.length > 0;
    }

    return barcode;
};


// =====================================================
// GET INVENTORY / STOCK
// =====================================================

exports.getInventory = async (req, res) => {

    try {

        const {
            search = '',
            status = 'All status'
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
                    item_name ILIKE $${values.length}
                    OR sku ILIKE $${values.length}
                    OR barcode ILIKE $${values.length}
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

                conditions.push(`
                    quantity > reorder_level
                `);

            } else if (status === 'Low Stock') {

                conditions.push(`
                    quantity > 0
                    AND quantity <= reorder_level
                `);

            } else if (status === 'Out of Stock') {

                conditions.push(`
                    quantity <= 0
                `);
            }
        }


        const whereClause =
            conditions.length > 0
                ? `WHERE ${conditions.join(' AND ')}`
                : '';


        // =================================================
        // LIST
        // =================================================

        const result = await pool.query(
            `
            SELECT
                id,
                item_name,
                sku,
                barcode,
                quantity,
                reorder_level,
                rate,
                (quantity * rate) AS value
            FROM inventory_stock
            ${whereClause}
            ORDER BY item_name ASC, id DESC
            `,
            values
        );


        // =================================================
        // FORMAT LIST
        // =================================================

        const items = result.rows.map(item => ({

            id: item.id,

            itemName:
                item.item_name,

            sku:
                item.sku,

            barcode:
                item.barcode,

            quantity:
                Number(item.quantity),

            reorderLevel:
                Number(item.reorder_level),

            rate:
                Number(item.rate),

            value:
                Number(item.value || 0),

            status:
                getStockStatus(
                    item.quantity,
                    item.reorder_level
                )
        }));


        // =================================================
        // SUMMARY
        // =================================================

        const summaryResult = await pool.query(
            `
            SELECT

                COUNT(*) AS items,

                COALESCE(
                    SUM(quantity),
                    0
                ) AS units_in_stock,

                COUNT(
                    CASE
                        WHEN quantity > 0
                        AND quantity <= reorder_level
                        THEN 1
                    END
                ) AS low_stock_alerts,

                COALESCE(
                    SUM(quantity * rate),
                    0
                ) AS stock_value

            FROM inventory_stock
            `
        );


        const summary = summaryResult.rows[0];


        // =================================================
        // LOW STOCK ALERTS
        // =================================================

        const alertsResult = await pool.query(
            `
            SELECT
                item_name,
                sku,
                quantity,
                reorder_level
            FROM inventory_stock
            WHERE quantity <= reorder_level
            ORDER BY quantity ASC, item_name ASC
            `
        );


        const lowStockAlerts =
            alertsResult.rows.map(item => ({

                itemName:
                    item.item_name,

                sku:
                    item.sku,

                quantity:
                    Number(item.quantity),

                reorderLevel:
                    Number(item.reorder_level),

                status:
                    getStockStatus(
                        item.quantity,
                        item.reorder_level
                    )
            }));


        // =================================================
        // RESPONSE
        // =================================================

        return res.status(200).json({

            success: true,

            filters: {
                search,
                status
            },

            summary: {

                items:
                    Number(summary.items),

                unitsInStock:
                    Number(summary.units_in_stock),

                lowStockAlerts:
                    Number(summary.low_stock_alerts),

                stockValue:
                    Number(summary.stock_value)
            },

            lowStockAlerts,

            inventory:
                items
        });


    } catch (error) {

        console.error(
            'Inventory Report Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch inventory',

            error:
                error.message
        });
    }
};


// =====================================================
// CREATE NEW STOCK ITEM
// =====================================================

exports.createInventoryItem = async (req, res) => {

    try {

        const {
            itemName,
            sku,
            barcode,
            quantity,
            reorderLevel,
            rate
        } = req.body;


        // =================================================
        // REQUIRED PAGE INPUTS
        // =================================================

        if (!itemName || !itemName.trim()) {

            return res.status(400).json({

                success: false,

                message:
                    'Item name is required'
            });
        }


        if (!sku || !sku.trim()) {

            return res.status(400).json({

                success: false,

                message:
                    'SKU is required'
            });
        }


        if (
            quantity === undefined ||
            quantity === null ||
            quantity === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Quantity is required'
            });
        }


        if (
            reorderLevel === undefined ||
            reorderLevel === null ||
            reorderLevel === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Reorder level is required'
            });
        }


        if (
            rate === undefined ||
            rate === null ||
            rate === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Rate is required'
            });
        }


        // =================================================
        // CHECK SKU
        // =================================================

        const skuCheck = await pool.query(
            `
            SELECT id
            FROM inventory_stock
            WHERE sku = $1
            LIMIT 1
            `,
            [sku.trim()]
        );


        if (skuCheck.rows.length > 0) {

            return res.status(409).json({

                success: false,

                message:
                    'SKU already exists'
            });
        }


        // =================================================
        // BARCODE
        // Blank = Auto Generate
        // =================================================

        let finalBarcode =
            barcode && barcode.trim()
                ? barcode.trim()
                : await generateBarcode();


        // =================================================
        // CHECK BARCODE
        // =================================================

        const barcodeCheck = await pool.query(
            `
            SELECT id
            FROM inventory_stock
            WHERE barcode = $1
            LIMIT 1
            `,
            [finalBarcode]
        );


        if (barcodeCheck.rows.length > 0) {

            return res.status(409).json({

                success: false,

                message:
                    'Barcode already exists'
            });
        }


        // =================================================
        // INSERT
        // =================================================

        const result = await pool.query(
            `
            INSERT INTO inventory_stock
            (
                item_name,
                sku,
                barcode,
                quantity,
                reorder_level,
                rate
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
            RETURNING
                id,
                item_name,
                sku,
                barcode,
                quantity,
                reorder_level,
                rate
            `,
            [
                itemName.trim(),
                sku.trim(),
                finalBarcode,
                Number(quantity),
                Number(reorderLevel),
                Number(rate)
            ]
        );


        const item = result.rows[0];


        return res.status(201).json({

            success: true,

            message:
                'Stock item created successfully.',

            item: {

                id:
                    item.id,

                itemName:
                    item.item_name,

                sku:
                    item.sku,

                barcode:
                    item.barcode,

                quantity:
                    Number(item.quantity),

                reorderLevel:
                    Number(item.reorder_level),

                rate:
                    Number(item.rate),

                value:
                    Number(item.quantity) *
                    Number(item.rate),

                status:
                    getStockStatus(
                        item.quantity,
                        item.reorder_level
                    )
            }
        });


    } catch (error) {

        console.error(
            'Create Inventory Item Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to create stock item',

            error:
                error.message
        });
    }
};


// =====================================================
// GET ITEM BY ID
// =====================================================

exports.getInventoryItem = async (req, res) => {

    try {

        const { id } = req.params;


        const result = await pool.query(
            `
            SELECT
                id,
                item_name,
                sku,
                barcode,
                quantity,
                reorder_level,
                rate
            FROM inventory_stock
            WHERE id = $1
            `,
            [id]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Stock item not found'
            });
        }


        const item = result.rows[0];


        return res.status(200).json({

            success: true,

            item: {

                id:
                    item.id,

                itemName:
                    item.item_name,

                sku:
                    item.sku,

                barcode:
                    item.barcode,

                quantity:
                    Number(item.quantity),

                reorderLevel:
                    Number(item.reorder_level),

                rate:
                    Number(item.rate),

                value:
                    Number(item.quantity) *
                    Number(item.rate),

                status:
                    getStockStatus(
                        item.quantity,
                        item.reorder_level
                    )
            }
        });


    } catch (error) {

        console.error(
            'Get Inventory Item Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to fetch stock item',

            error:
                error.message
        });
    }
};


// =====================================================
// UPDATE STOCK ITEM
// =====================================================

exports.updateInventoryItem = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            itemName,
            sku,
            barcode,
            quantity,
            reorderLevel,
            rate
        } = req.body;


        if (!itemName || !itemName.trim()) {

            return res.status(400).json({

                success: false,

                message:
                    'Item name is required'
            });
        }


        if (!sku || !sku.trim()) {

            return res.status(400).json({

                success: false,

                message:
                    'SKU is required'
            });
        }


        if (
            quantity === undefined ||
            quantity === null ||
            quantity === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Quantity is required'
            });
        }


        if (
            reorderLevel === undefined ||
            reorderLevel === null ||
            reorderLevel === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Reorder level is required'
            });
        }


        if (
            rate === undefined ||
            rate === null ||
            rate === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Rate is required'
            });
        }


        const existing = await pool.query(
            `
            SELECT id
            FROM inventory_stock
            WHERE id = $1
            `,
            [id]
        );


        if (existing.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Stock item not found'
            });
        }


        const result = await pool.query(
            `
            UPDATE inventory_stock

            SET
                item_name = $1,
                sku = $2,
                barcode = $3,
                quantity = $4,
                reorder_level = $5,
                rate = $6

            WHERE id = $7

            RETURNING
                id,
                item_name,
                sku,
                barcode,
                quantity,
                reorder_level,
                rate
            `,
            [
                itemName.trim(),
                sku.trim(),
                barcode && barcode.trim()
                    ? barcode.trim()
                    : await generateBarcode(),
                Number(quantity),
                Number(reorderLevel),
                Number(rate),
                id
            ]
        );


        const item = result.rows[0];


        return res.status(200).json({

            success: true,

            message:
                'Stock item updated successfully.',

            item: {

                id:
                    item.id,

                itemName:
                    item.item_name,

                sku:
                    item.sku,

                barcode:
                    item.barcode,

                quantity:
                    Number(item.quantity),

                reorderLevel:
                    Number(item.reorder_level),

                rate:
                    Number(item.rate),

                value:
                    Number(item.quantity) *
                    Number(item.rate),

                status:
                    getStockStatus(
                        item.quantity,
                        item.reorder_level
                    )
            }
        });


    } catch (error) {

        console.error(
            'Update Inventory Item Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to update stock item',

            error:
                error.message
        });
    }
};


// =====================================================
// ADD / REMOVE STOCK
// PAGE + / - BUTTON
// =====================================================

exports.adjustStock = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            quantity
        } = req.body;


        if (
            quantity === undefined ||
            quantity === null ||
            quantity === ''
        ) {

            return res.status(400).json({

                success: false,

                message:
                    'Quantity is required'
            });
        }


        const change =
            Number(quantity);


        if (!Number.isInteger(change) || change === 0) {

            return res.status(400).json({

                success: false,

                message:
                    'Quantity must be a non-zero integer'
            });
        }


        const result = await pool.query(
            `
            UPDATE inventory_stock

            SET
                quantity =
                    GREATEST(
                        quantity + $1,
                        0
                    )

            WHERE id = $2

            RETURNING
                id,
                item_name,
                sku,
                barcode,
                quantity,
                reorder_level,
                rate
            `,
            [
                change,
                id
            ]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Stock item not found'
            });
        }


        const item = result.rows[0];


        return res.status(200).json({

            success: true,

            message:
                'Stock updated successfully.',

            item: {

                id:
                    item.id,

                itemName:
                    item.item_name,

                sku:
                    item.sku,

                barcode:
                    item.barcode,

                quantity:
                    Number(item.quantity),

                reorderLevel:
                    Number(item.reorder_level),

                rate:
                    Number(item.rate),

                value:
                    Number(item.quantity) *
                    Number(item.rate),

                status:
                    getStockStatus(
                        item.quantity,
                        item.reorder_level
                    )
            }
        });


    } catch (error) {

        console.error(
            'Adjust Stock Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to update stock',

            error:
                error.message
        });
    }
};


// =====================================================
// BARCODE SEARCH / SCAN
// =====================================================

exports.getByBarcode = async (req, res) => {

    try {

        const { barcode } = req.params;


        const result = await pool.query(
            `
            SELECT
                id,
                item_name,
                sku,
                barcode,
                quantity,
                reorder_level,
                rate
            FROM inventory_stock
            WHERE barcode = $1
            `,
            [barcode]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({

                success: false,

                message:
                    'Barcode not found'
            });
        }


        const item = result.rows[0];


        return res.status(200).json({

            success: true,

            item: {

                id:
                    item.id,

                itemName:
                    item.item_name,

                sku:
                    item.sku,

                barcode:
                    item.barcode,

                quantity:
                    Number(item.quantity),

                reorderLevel:
                    Number(item.reorder_level),

                rate:
                    Number(item.rate),

                value:
                    Number(item.quantity) *
                    Number(item.rate),

                status:
                    getStockStatus(
                        item.quantity,
                        item.reorder_level
                    )
            }
        });


    } catch (error) {

        console.error(
            'Barcode Search Error:',
            error
        );

        return res.status(500).json({

            success: false,

            message:
                'Failed to find barcode',

            error:
                error.message
        });
    }
};