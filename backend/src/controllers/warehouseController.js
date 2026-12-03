const pool = require("../config/db");

const getWarehouses = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, code, address
      FROM warehouses
      ORDER BY id DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Get warehouses error:", error.message);
    res.status(500).json({ message: "Failed to fetch warehouses" });
  }
};

const createWarehouse = async (req, res) => {
  try {
    const { name, code, address } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Warehouse name is required"
      });
    }

    const result = await pool.query(
      `INSERT INTO warehouses (name, code, address)
       VALUES ($1, $2, $3)
       RETURNING id, name, code, address`,
      [name.trim(), code || null, address || null]
    );

    res.status(201).json({
      message: "Warehouse created successfully",
      warehouse: result.rows[0]
    });
  } catch (error) {
    console.error("Create warehouse error:", error.message);
    res.status(500).json({ message: "Failed to create warehouse" });
  }
};

const getInventory = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        product,
        sku,
        warehouse_id,
        quantity,
        status
      FROM inventory_stock
      ORDER BY id DESC
    `);

    const summary = await pool.query(`
      SELECT
        COUNT(DISTINCT sku)::int AS skus_in_stock,
        COUNT(*) FILTER (
          WHERE LOWER(status) IN ('low stock', 'low')
        )::int AS low_stock_alerts
      FROM inventory_stock
    `);

    const warehouseCount = await pool.query(`
      SELECT COUNT(*)::int AS warehouses
      FROM warehouses
    `);

    res.json({
      summary: {
        skusInStock: summary.rows[0].skus_in_stock,
        lowStockAlerts: summary.rows[0].low_stock_alerts,
        warehouses: warehouseCount.rows[0].warehouses,
        stockValue: 0
      },
      stockLedger: result.rows
    });
  } catch (error) {
    console.error("Get inventory error:", error.message);
    res.status(500).json({ message: "Failed to fetch inventory" });
  }
};

module.exports = {
  getWarehouses,
  createWarehouse,
  getInventory
};