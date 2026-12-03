const pool = require('../config/db');

// =====================================================
// CREATE CATEGORY
// =====================================================

exports.createCategory = async (req, res) => {
  try {

    const {
      category_name,
      description
    } = req.body;

    if (!category_name) {
      return res.status(400).json({
        message: 'Category name is required'
      });
    }

    const existing = await pool.query(
      `
      SELECT id
      FROM product_categories
      WHERE category_name = $1
      `,
      [category_name]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'Category already exists'
      });
    }

    const result = await pool.query(
      `
      INSERT INTO product_categories
      (
        category_name,
        description
      )
      VALUES ($1,$2)
      RETURNING *
      `,
      [
        category_name,
        description || null
      ]
    );

    res.status(201).json({
      message: 'Category created successfully',
      category: result.rows[0]
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};


// =====================================================
// GET ALL CATEGORIES
// =====================================================

exports.getAllCategories = async (req, res) => {
  try {

    const result = await pool.query(
      `
      SELECT *
      FROM product_categories
      ORDER BY id DESC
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