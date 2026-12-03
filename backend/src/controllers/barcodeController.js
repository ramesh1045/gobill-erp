const pool = require('../config/db');
const bwipjs = require('bwip-js');

// =====================================================
// GENERATE BARCODE
// =====================================================

exports.generateBarcode = async (req, res) => {
  try {

    const { product_id, barcode } = req.body;

    if (!product_id) {
      return res.status(400).json({
        message: 'product_id is required'
      });
    }

    // Check product
    const productResult = await pool.query(
      `SELECT *
       FROM products
       WHERE id=$1`,
      [product_id]
    );

    if (productResult.rows.length === 0) {
      return res.status(404).json({
        message: 'Product not found'
      });
    }

    let finalBarcode = barcode;

    // Generate barcode automatically
    if (!finalBarcode) {

      finalBarcode =
        '890' +
        Date.now().toString().slice(-10);
    }

    // Check duplicate
    const existing = await pool.query(
      `SELECT *
       FROM product_barcodes
       WHERE barcode=$1`,
      [finalBarcode]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        message: 'Barcode already exists'
      });
    }

    // Save barcode
    const result = await pool.query(
      `INSERT INTO product_barcodes
       (
         product_id,
         barcode,
         barcode_type
       )
       VALUES ($1,$2,'CODE128')
       RETURNING *`,
      [
        product_id,
        finalBarcode
      ]
    );

    res.status(201).json({
      message: 'Barcode generated successfully',
      barcode: result.rows[0]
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
// GET BARCODE BY PRODUCT
// =====================================================

exports.getBarcodeByProduct = async (req, res) => {
  try {

    const { product_id } = req.params;

    const result = await pool.query(
      `SELECT
         pb.*,
         p.product_name AS product_name
       FROM product_barcodes pb
       JOIN products p
         ON pb.product_id = p.id
       WHERE pb.product_id=$1
       ORDER BY pb.id DESC`,
      [product_id]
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


// =====================================================
// SCAN BARCODE
// =====================================================

exports.scanBarcode = async (req, res) => {
  try {

    const { barcode } = req.params;

    const result = await pool.query(
      `SELECT
         pb.id AS barcode_id,
         pb.barcode,
         pb.barcode_type,
         p.*
       FROM product_barcodes pb
       JOIN products p
         ON pb.product_id = p.id
       WHERE pb.barcode=$1
       AND pb.is_active=true`,
      [barcode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Barcode not found'
      });
    }

    res.json({
      message: 'Barcode scanned successfully',
      product: result.rows[0]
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
// PRINT BARCODE
// =====================================================

exports.printBarcode = async (req, res) => {
  try {

    const { barcode } = req.params;

    const result = await pool.query(
      `SELECT
         pb.barcode,
         pb.barcode_type,
         p.product_name AS product_name
       FROM product_barcodes pb
       JOIN products p
         ON pb.product_id=p.id
       WHERE pb.barcode=$1`,
      [barcode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Barcode not found'
      });
    }

    const data = result.rows[0];

    const png = await bwipjs.toBuffer({
      bcid: 'code128',
      text: data.barcode,
      scale: 3,
      height: 10,
      includetext: true,
      textxalign: 'center'
    });

    res.setHeader(
      'Content-Type',
      'image/png'
    );

    res.setHeader(
      'Content-Disposition',
      `inline; filename="${data.barcode}.png"`
    );

    res.send(png);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: 'Barcode generation error',
      error: err.message
    });
  }
};


// =====================================================
// DELETE BARCODE
// =====================================================

exports.deleteBarcode = async (req, res) => {
  try {

    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM product_barcodes
       WHERE id=$1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Barcode not found'
      });
    }

    res.json({
      message: 'Barcode deleted successfully'
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};