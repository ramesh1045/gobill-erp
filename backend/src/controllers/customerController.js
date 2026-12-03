const pool = require("../config/db");

// GET /api/customers
// Customer list + search + type/status filters
exports.getCustomers = async (req, res) => {
  try {
    const {
      search = "",
      type = "All types",
      status = "All status",
    } = req.query;

    const values = [];
    const conditions = [];

    if (search.trim()) {
      values.push(`%${search.trim()}%`);
      const p = values.length;

      conditions.push(`(
        customer_name ILIKE $${p}
        OR company_name ILIKE $${p}
        OR mobile_number ILIKE $${p}
        OR contact_number ILIKE $${p}
        OR email ILIKE $${p}
        OR gstin ILIKE $${p}
        OR city ILIKE $${p}
      )`);
    }

    if (["Retail", "Wholesale"].includes(type)) {
      values.push(type);
      conditions.push(`customer_type = $${values.length}`);
    }

    if (["Active", "Inactive"].includes(status)) {
      values.push(status);
      conditions.push(`account_status = $${values.length}`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const result = await pool.query(
      `SELECT
        id,
        customer_name,
        company_name,
        customer_type,
        account_status,
        gstin,
        pan_number,
        mobile_number,
        email,
        city,
        state,
        country,
        pin_code,
        opening_balance,
        credit_limit,
        billing_address,
        shipping_address,
        notes
      FROM customers
      ${whereClause}
      ORDER BY id DESC`,
      values
    );

    res.status(200).json({
      count: result.rows.length,
      customers: result.rows,
    });
  } catch (error) {
    console.error("Get customers error:", error);
    res.status(500).json({
      message: "Unable to fetch customers",
      error: error.message,
    });
  }
};

// POST /api/customers
// Create customer from the New Customer form
exports.createCustomer = async (req, res) => {
  try {
    const {
      customer_name,
      company_name = "",
      customer_type = "Retail",
      account_status = "Active",
      gstin = "",
      pan_number = "",
      mobile_number = "",
      email = "",
      city = "",
      state = "",
      country = "IN",
      pin_code = "",
      opening_balance = 0,
      credit_limit = 0,
      billing_address = "",
      shipping_address = "",
      notes = "",
    } = req.body;

    if (!customer_name || !customer_name.trim()) {
      return res.status(400).json({
        message: "Customer Name is required",
      });
    }

    if (!["Retail", "Wholesale"].includes(customer_type)) {
      return res.status(400).json({
        message: "Customer Type must be Retail or Wholesale",
      });
    }

    if (!["Active", "Inactive"].includes(account_status)) {
      return res.status(400).json({
        message: "Status must be Active or Inactive",
      });
    }

    const openingBalance = Number(opening_balance);
    const creditLimit = Number(credit_limit);

    if (
      !Number.isFinite(openingBalance) ||
      !Number.isFinite(creditLimit) ||
      openingBalance < 0 ||
      creditLimit < 0
    ) {
      return res.status(400).json({
        message: "Opening Balance and Credit Limit must be valid non-negative numbers",
      });
    }

    const result = await pool.query(
      `INSERT INTO customers (
        customer_name,
        company_name,
        customer_type,
        account_status,
        gstin,
        pan_number,
        mobile_number,
        email,
        city,
        state,
        country,
        pin_code,
        opening_balance,
        credit_limit,
        billing_address,
        shipping_address,
        notes
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17
      )
      RETURNING
        id,
        customer_name,
        company_name,
        customer_type,
        account_status,
        gstin,
        pan_number,
        mobile_number,
        email,
        city,
        state,
        country,
        pin_code,
        opening_balance,
        credit_limit,
        billing_address,
        shipping_address,
        notes`,
      [
        customer_name.trim(),
        company_name,
        customer_type,
        account_status,
        gstin,
        pan_number,
        mobile_number,
        email,
        city,
        state,
        country,
        pin_code,
        openingBalance,
        creditLimit,
        billing_address,
        shipping_address,
        notes,
      ]
    );

    res.status(201).json({
      message: "Customer created successfully",
      customer: result.rows[0],
    });
  } catch (error) {
    console.error("Create customer error:", error);
    res.status(500).json({
      message: "Unable to create customer",
      error: error.message,
    });
  }
};