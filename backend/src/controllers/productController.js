const pool = require("../config/db");

const getProducts = async (req, res) => {
  try {
    const search = (req.query.search || "").trim();

    const result = await pool.query(
      `SELECT id, name, sku, hsn_code, barcode,
              gst_percent, cost_price, selling_price,
              mrp, reorder_level, category, brand, unit, description
       FROM products
       WHERE name ILIKE $1
          OR sku ILIKE $1
          OR COALESCE(hsn_code, '') ILIKE $1
       ORDER BY id DESC`,
      [`%${search}%`]
    );

    res.json({
      count: result.rows.length,
      products: result.rows
    });
  } catch (error) {
    console.error("Get products error:", error.message);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

const createProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      hsn_code,
      barcode,
      gst_percent = 18,
      cost_price,
      selling_price,
      mrp,
      reorder_level = 0,
      category,
      brand,
      unit,
      description
    } = req.body;

    if (!name || !name.trim() || !sku || !sku.trim()) {
      return res.status(400).json({
        message: "Name and SKU are required"
      });
    }

    if (
      cost_price === undefined ||
      selling_price === undefined ||
      !Number.isFinite(Number(cost_price)) ||
      !Number.isFinite(Number(selling_price)) ||
      !Number.isFinite(Number(gst_percent)) ||
      !Number.isFinite(Number(reorder_level)) ||
      Number(cost_price) < 0 ||
      Number(selling_price) < 0 ||
      Number(gst_percent) < 0 ||
      Number(gst_percent) > 100 ||
      Number(reorder_level) < 0
    ) {
      return res.status(400).json({
        message: "Enter valid GST, cost price, selling price and reorder level"
      });
    }

    for (const [field, value] of [["mrp", mrp]]) {
      if (
        value !== undefined &&
        value !== null &&
        value !== "" &&
        (!Number.isFinite(Number(value)) || Number(value) < 0)
      ) {
        return res.status(400).json({
          message: `Enter a valid ${field}`
        });
      }
    }

    const result = await pool.query(
      `INSERT INTO products (
        name, sku, hsn_code, barcode, gst_percent,
        cost_price, selling_price, mrp, reorder_level,
        category, brand, unit, description
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING id, name, sku, hsn_code, barcode,
                gst_percent, cost_price, selling_price,
                mrp, reorder_level, category, brand, unit, description`,
      [
        name.trim(),
        sku.trim(),
        hsn_code || null,
        barcode || null,
        Number(gst_percent),
        Number(cost_price),
        Number(selling_price),
        mrp === "" || mrp === undefined || mrp === null
          ? null
          : Number(mrp),
        Number(reorder_level),
        category || null,
        brand || null,
        unit || null,
        description || null
      ]
    );

    res.status(201).json({
      message: "Product created successfully",
      product: result.rows[0]
    });
  } catch (error) {
    console.error("Create product error:", {
      code: error.code,
      message: error.message,
      constraint: error.constraint,
      detail: error.detail
    });

    if (
      error.code === "23505" &&
      error.constraint === "products_sku_key"
    ) {
      return res.status(409).json({
        message: "SKU already exists"
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        message: "Duplicate value exists",
        detail: error.detail
      });
    }

    res.status(500).json({
      message: "Failed to create product",
      error: error.message
    });
  }
};

module.exports = {
  getProducts,
  createProduct
};