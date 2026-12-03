const pool = require('../config/db');

const getWarehouseStock = async (
    client,
    warehouseId,
    productId
) => {

    const result = await client.query(
        `
        SELECT *
        FROM warehouse_stock
        WHERE warehouse_id=$1
        AND product_id=$2
        FOR UPDATE
        `,
        [warehouseId, productId]
    );

    if (result.rows.length > 0) {
        return result.rows[0];
    }

    const insertResult = await client.query(
        `
        INSERT INTO warehouse_stock
        (
            warehouse_id,
            product_id,
            quantity
        )
        VALUES
        ($1,$2,0)
        RETURNING *
        `,
        [warehouseId, productId]
    );

    return insertResult.rows[0];
};

const updateProductTotalStock = async (
    client,
    productId
) => {

    const result = await client.query(
        `
        SELECT COALESCE(SUM(quantity),0) AS total_stock
        FROM warehouse_stock
        WHERE product_id=$1
        `,
        [productId]
    );

    const totalStock =
        Number(result.rows[0].total_stock);

    await client.query(
        `
        UPDATE products
        SET current_stock=$1
        WHERE id=$2
        `,
        [
            totalStock,
            productId
        ]
    );

    return totalStock;
};

exports.openingStock = async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            product_id,
            warehouse_id,
            quantity,
            created_by,
            remarks
        } = req.body;

        if (
            !product_id ||
            !warehouse_id ||
            quantity === undefined
        ) {

            return res.status(400).json({
                message:
                    'product_id, warehouse_id and quantity are required'
            });
        }

        if (Number(quantity) <= 0) {

            return res.status(400).json({
                message:
                    'Quantity must be greater than 0'
            });
        }

        await client.query('BEGIN');

        // Check product
        const productResult =
            await client.query(
                `
                SELECT *
                FROM products
                WHERE id=$1
                `,
                [product_id]
            );

        if (productResult.rows.length === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Product not found'
            });
        }

        const stock =
            await getWarehouseStock(
                client,
                warehouse_id,
                product_id
            );

        const before =
            Number(stock.quantity);

        const after =
            before + Number(quantity);

        await client.query(
            `
            UPDATE warehouse_stock
            SET quantity=$1,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=$2
            `,
            [
                after,
                stock.id
            ]
        );

        await client.query(
            `
            INSERT INTO stock_transactions
            (
                product_id,
                warehouse_id,
                transaction_type,
                quantity,
                stock_before,
                stock_after,
                reason,
                created_by
            )
            VALUES
            (
                $1,$2,'OPENING',$3,$4,$5,$6,$7
            )
            `,
            [
                product_id,
                warehouse_id,
                quantity,
                before,
                after,
                remarks || 'Opening stock',
                created_by || 'Admin'
            ]
        );

        const totalStock =
            await updateProductTotalStock(
                client,
                product_id
            );

        await client.query('COMMIT');

        res.status(201).json({
            message:
                'Opening stock added successfully',

            productId: product_id,
            warehouseId: warehouse_id,
            quantity: Number(quantity),
            warehouseStock: after,
            totalStock
        });

    } catch (err) {

        await client.query('ROLLBACK');

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });

    } finally {

        client.release();
    }
};

exports.purchaseStock = async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            product_id,
            warehouse_id,
            quantity,
            reference_id,
            created_by,
            remarks
        } = req.body;

        if (
            !product_id ||
            !warehouse_id ||
            quantity === undefined
        ) {

            return res.status(400).json({
                message:
                    'product_id, warehouse_id and quantity are required'
            });
        }

        if (Number(quantity) <= 0) {

            return res.status(400).json({
                message:
                    'Quantity must be greater than 0'
            });
        }

        await client.query('BEGIN');

        const product =
            await client.query(
                `SELECT id FROM products WHERE id=$1`,
                [product_id]
            );

        if (product.rows.length === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                message: 'Product not found'
            });
        }

        const stock =
            await getWarehouseStock(
                client,
                warehouse_id,
                product_id
            );

        const before =
            Number(stock.quantity);

        const after =
            before + Number(quantity);

        await client.query(
            `
            UPDATE warehouse_stock
            SET quantity=$1,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=$2
            `,
            [
                after,
                stock.id
            ]
        );

        await client.query(
            `
            INSERT INTO stock_transactions
            (
                product_id,
                warehouse_id,
                transaction_type,
                quantity,
                stock_before,
                stock_after,
                reference_type,
                reference_id,
                reason,
                created_by
            )
            VALUES
            (
                $1,$2,'PURCHASE',$3,$4,$5,
                'PURCHASE',$6,$7,$8
            )
            `,
            [
                product_id,
                warehouse_id,
                quantity,
                before,
                after,
                reference_id || null,
                remarks || 'Purchase stock',
                created_by || 'Admin'
            ]
        );

        const totalStock =
            await updateProductTotalStock(
                client,
                product_id
            );

        await client.query('COMMIT');

        res.status(201).json({
            message:
                'Purchase stock added successfully',

            productId: product_id,
            warehouseId: warehouse_id,
            quantity: Number(quantity),
            warehouseStock: after,
            totalStock
        });

    } catch (err) {

        await client.query('ROLLBACK');

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });

    } finally {

        client.release();
    }
};

exports.saleStock = async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            product_id,
            warehouse_id,
            quantity,
            reference_id,
            created_by,
            remarks
        } = req.body;

        if (
            !product_id ||
            !warehouse_id ||
            quantity === undefined
        ) {

            return res.status(400).json({
                message:
                    'product_id, warehouse_id and quantity are required'
            });
        }

        if (Number(quantity) <= 0) {

            return res.status(400).json({
                message:
                    'Quantity must be greater than 0'
            });
        }

        await client.query('BEGIN');

        const stock =
            await getWarehouseStock(
                client,
                warehouse_id,
                product_id
            );

        const before =
            Number(stock.quantity);

        const saleQuantity =
            Number(quantity);

        if (before < saleQuantity) {

            await client.query('ROLLBACK');

            return res.status(400).json({
                message: 'Insufficient stock',
                availableStock: before,
                requestedQuantity: saleQuantity
            });
        }

        const after =
            before - saleQuantity;

        await client.query(
            `
            UPDATE warehouse_stock
            SET quantity=$1,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=$2
            `,
            [
                after,
                stock.id
            ]
        );

        await client.query(
            `
            INSERT INTO stock_transactions
            (
                product_id,
                warehouse_id,
                transaction_type,
                quantity,
                stock_before,
                stock_after,
                reference_type,
                reference_id,
                reason,
                created_by
            )
            VALUES
            (
                $1,$2,'SALE',$3,$4,$5,
                'SALE',$6,$7,$8
            )
            `,
            [
                product_id,
                warehouse_id,
                saleQuantity,
                before,
                after,
                reference_id || null,
                remarks || 'Sale stock',
                created_by || 'Admin'
            ]
        );

        const totalStock =
            await updateProductTotalStock(
                client,
                product_id
            );

        await client.query('COMMIT');

        res.json({
            message:
                'Sale stock deducted successfully',

            productId: product_id,
            warehouseId: warehouse_id,
            quantity: saleQuantity,
            warehouseStock: after,
            totalStock
        });

    } catch (err) {

        await client.query('ROLLBACK');

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });

    } finally {

        client.release();
    }
};

exports.adjustment = async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            product_id,
            warehouse_id,
            quantity,
            adjustment_type,
            reason,
            created_by
        } = req.body;

        if (
            !product_id ||
            !warehouse_id ||
            quantity === undefined ||
            !adjustment_type
        ) {

            return res.status(400).json({
                message:
                    'product_id, warehouse_id, quantity and adjustment_type are required'
            });
        }

        if (
            !['IN', 'OUT'].includes(
                adjustment_type.toUpperCase()
            )
        ) {

            return res.status(400).json({
                message:
                    'adjustment_type must be IN or OUT'
            });
        }

        if (Number(quantity) <= 0) {

            return res.status(400).json({
                message:
                    'Quantity must be greater than 0'
            });
        }

        await client.query('BEGIN');

        const stock =
            await getWarehouseStock(
                client,
                warehouse_id,
                product_id
            );

        const before =
            Number(stock.quantity);

        const adjustmentQuantity =
            Number(quantity);

        let after;
        let transactionType;

        if (
            adjustment_type.toUpperCase() === 'IN'
        ) {

            after =
                before + adjustmentQuantity;

            transactionType =
                'ADJUSTMENT_IN';

        } else {

            if (
                before < adjustmentQuantity
            ) {

                await client.query('ROLLBACK');

                return res.status(400).json({
                    message:
                        'Insufficient stock for adjustment',
                    availableStock: before
                });
            }

            after =
                before - adjustmentQuantity;

            transactionType =
                'ADJUSTMENT_OUT';
        }

        await client.query(
            `
            UPDATE warehouse_stock
            SET quantity=$1,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=$2
            `,
            [
                after,
                stock.id
            ]
        );

        await client.query(
            `
            INSERT INTO stock_transactions
            (
                product_id,
                warehouse_id,
                transaction_type,
                quantity,
                stock_before,
                stock_after,
                reason,
                created_by
            )
            VALUES
            ($1,$2,$3,$4,$5,$6,$7,$8)
            `,
            [
                product_id,
                warehouse_id,
                transactionType,
                adjustmentQuantity,
                before,
                after,
                reason || 'Stock adjustment',
                created_by || 'Admin'
            ]
        );

        const totalStock =
            await updateProductTotalStock(
                client,
                product_id
            );

        await client.query('COMMIT');

        res.json({
            message:
                'Stock adjustment completed successfully',

            productId: product_id,
            warehouseId: warehouse_id,
            adjustmentType:
                adjustment_type.toUpperCase(),

            quantity:
                adjustmentQuantity,

            warehouseStock:
                after,

            totalStock
        });

    } catch (err) {

        await client.query('ROLLBACK');

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });

    } finally {

        client.release();
    }
};

exports.transferStock = async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            product_id,
            from_warehouse_id,
            to_warehouse_id,
            quantity,
            remarks,
            created_by
        } = req.body;

        if (
            !product_id ||
            !from_warehouse_id ||
            !to_warehouse_id ||
            quantity === undefined
        ) {

            return res.status(400).json({
                message:
                    'product_id, from_warehouse_id, to_warehouse_id and quantity are required'
            });
        }

        if (
            Number(from_warehouse_id) ===
            Number(to_warehouse_id)
        ) {

            return res.status(400).json({
                message:
                    'Source and destination warehouse cannot be same'
            });
        }

        if (Number(quantity) <= 0) {

            return res.status(400).json({
                message:
                    'Quantity must be greater than 0'
            });
        }

        await client.query('BEGIN');

        const sourceStock =
            await getWarehouseStock(
                client,
                from_warehouse_id,
                product_id
            );

        const sourceBefore =
            Number(sourceStock.quantity);

        const transferQuantity =
            Number(quantity);

        if (
            sourceBefore <
            transferQuantity
        ) {

            await client.query('ROLLBACK');

            return res.status(400).json({
                message:
                    'Insufficient stock in source warehouse',

                availableStock:
                    sourceBefore
            });
        }

        const destinationStock =
            await getWarehouseStock(
                client,
                to_warehouse_id,
                product_id
            );

        const destinationBefore =
            Number(destinationStock.quantity);

        const sourceAfter =
            sourceBefore -
            transferQuantity;

        const destinationAfter =
            destinationBefore +
            transferQuantity;

        // Source update
        await client.query(
            `
            UPDATE warehouse_stock
            SET quantity=$1,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=$2
            `,
            [
                sourceAfter,
                sourceStock.id
            ]
        );

        // Destination update
        await client.query(
            `
            UPDATE warehouse_stock
            SET quantity=$1,
                updated_at=CURRENT_TIMESTAMP
            WHERE id=$2
            `,
            [
                destinationAfter,
                destinationStock.id
            ]
        );

        // Transfer master record
        const transfer =
            await client.query(
                `
                INSERT INTO stock_transfers
                (
                    product_id,
                    from_warehouse_id,
                    to_warehouse_id,
                    quantity,
                    remarks,
                    created_by
                )
                VALUES
                ($1,$2,$3,$4,$5,$6)
                RETURNING *
                `,
                [
                    product_id,
                    from_warehouse_id,
                    to_warehouse_id,
                    transferQuantity,
                    remarks || null,
                    created_by || 'Admin'
                ]
            );

        const transferId =
            transfer.rows[0].id;

        // Source transaction
        await client.query(
            `
            INSERT INTO stock_transactions
            (
                product_id,
                warehouse_id,
                transaction_type,
                quantity,
                stock_before,
                stock_after,
                reference_type,
                reference_id,
                reason,
                created_by
            )
            VALUES
            (
                $1,$2,'TRANSFER_OUT',$3,$4,$5,
                'TRANSFER',$6,$7,$8
            )
            `,
            [
                product_id,
                from_warehouse_id,
                transferQuantity,
                sourceBefore,
                sourceAfter,
                transferId,
                remarks || 'Stock transfer out',
                created_by || 'Admin'
            ]
        );

        // Destination transaction
        await client.query(
            `
            INSERT INTO stock_transactions
            (
                product_id,
                warehouse_id,
                transaction_type,
                quantity,
                stock_before,
                stock_after,
                reference_type,
                reference_id,
                reason,
                created_by
            )
            VALUES
            (
                $1,$2,'TRANSFER_IN',$3,$4,$5,
                'TRANSFER',$6,$7,$8
            )
            `,
            [
                product_id,
                to_warehouse_id,
                transferQuantity,
                destinationBefore,
                destinationAfter,
                transferId,
                remarks || 'Stock transfer in',
                created_by || 'Admin'
            ]
        );

        const totalStock =
            await updateProductTotalStock(
                client,
                product_id
            );

        await client.query('COMMIT');

        res.status(201).json({
            message:
                'Stock transferred successfully',

            transfer:
                transfer.rows[0],

            sourceStock:
                sourceAfter,

            destinationStock:
                destinationAfter,

            totalStock
        });

    } catch (err) {

        await client.query('ROLLBACK');

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });

    } finally {

        client.release();
    }
};

exports.getAllStock = async (req, res) => {

    try {

        const result =
            await pool.query(
                `
                SELECT
                    p.id AS product_id,
                    p.product_name,
                    p.current_stock,
                    p.low_stock_limit
                FROM products p
                ORDER BY p.id DESC
                `
            );

        res.json(result.rows);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });
    }
};

exports.lowStock = async (req, res) => {

    try {

        const result =
            await pool.query(
                `
                SELECT
                    id AS product_id,
                    product_name,
                    current_stock,
                    low_stock_limit
                FROM products
                WHERE current_stock <= low_stock_limit
                ORDER BY current_stock ASC
                `
            );

        res.json({
            count: result.rows.length,
            products: result.rows
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });
    }
};

exports.getProductStock = async (req, res) => {

    try {

        const { productId } =
            req.params;

        const result =
            await pool.query(
                `
                SELECT
                    ws.id,
                    ws.product_id,
                    p.product_name,
                    ws.warehouse_id,
                    w.warehouse_name,
                    ws.quantity
                FROM warehouse_stock ws
                JOIN products p
                    ON p.id=ws.product_id
                JOIN warehouses w
                    ON w.id=ws.warehouse_id
                WHERE ws.product_id=$1
                ORDER BY w.warehouse_name
                `,
                [productId]
            );

        res.json(result.rows);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });
    }
};

exports.getTransactions = async (req, res) => {

    try {

        const result =
            await pool.query(
                `
                SELECT
                    st.*,
                    p.product_name,
                    w.warehouse_name
                FROM stock_transactions st

                JOIN products p
                    ON p.id=st.product_id

                JOIN warehouses w
                    ON w.id=st.warehouse_id

                ORDER BY st.created_at DESC
                `
            );

        res.json(result.rows);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: 'Server error',
            error: err.message
        });
    }
};