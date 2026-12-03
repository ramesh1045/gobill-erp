
const pool = require("../config/db");

// GET /api/suppliers
// GET /api/suppliers?search=ABC
const getSuppliers = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();

    const result = await pool.query(
      `SELECT
         id,
         name,
         email,
         phone,
         gstin,
         city,
         state,
         pincode,
         opening_balance,
         address
       FROM suppliers
       WHERE
         $1 = ''
         OR name ILIKE '%' || $1 || '%'
         OR email ILIKE '%' || $1 || '%'
         OR phone ILIKE '%' || $1 || '%'
         OR gstin ILIKE '%' || $1 || '%'
         OR city ILIKE '%' || $1 || '%'
       ORDER BY id DESC`,
      [search]
    );

    res.status(200).json({
      count: result.rows.length,
      suppliers: result.rows
    });
  } catch (error) {
    console.error("Get suppliers error:", error);
    res.status(500).json({
      message: "Failed to load suppliers."
    });
  }
};

// POST /api/suppliers
const createSupplier = async (req, res) => {
  try {
    const {
      name,
      email = "",
      phone = "",
      gstin = "",
      city = "",
      state = "",
      pincode = "",
      opening_balance = 0,
      address = ""
    } = req.body;

    if (!String(name || "").trim()) {
      return res.status(400).json({
        message: "Name is required."
      });
    }

    const openingBalance = Number(opening_balance);

    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      return res.status(400).json({
        message: "Opening balance must be zero or a positive number."
      });
    }

    const result = await pool.query(
      `INSERT INTO suppliers (
         name,
         email,
         phone,
         gstin,
         city,
         state,
         pincode,
         opening_balance,
         address
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING
         id,
         name,
         email,
         phone,
         gstin,
         city,
         state,
         pincode,
         opening_balance,
         address`,
      [
        String(name).trim(),
        email,
        phone,
        gstin,
        city,
        state,
        pincode,
        openingBalance,
        address
      ]
    );

    return res.status(201).json({
      message: "Supplier created successfully.",
      supplier: result.rows[0]
    });
  } catch (error) {
    console.error("Create supplier error:", error);
    return res.status(500).json({
      message: "Failed to create supplier."
    });
  }
};

module.exports = {
  getSuppliers,
  createSupplier
};
