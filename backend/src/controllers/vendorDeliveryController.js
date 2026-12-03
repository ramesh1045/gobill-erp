const pool = require("../config/db");

const DELIVERY_STATUSES = [
  "Scheduled",
  "In transit",
  "Delivered",
  "Delayed",
  "Cancelled",
];

// GET /api/vendor-deliveries
// GET /api/vendor-deliveries?status=Scheduled&search=Acme
exports.getDeliveries = async (req, res) => {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const values = [];

    if (status && status !== "All statuses") {
      if (!DELIVERY_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid delivery status" });
      }

      values.push(status);
      conditions.push(`d.status = $${values.length}`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(`(
        d.po_reference ILIKE $${values.length}
        OR d.vendor ILIKE $${values.length}
        OR d.vehicle ILIKE $${values.length}
        OR d.driver ILIKE $${values.length}
        OR d.tracking_no ILIKE $${values.length}
      )`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const result = await pool.query(
      `SELECT
         id,
         po_reference,
         vendor,
         scheduled_date,
         delivered_date,
         driver,
         vehicle,
         tracking_no,
         status
       FROM public.vendor_deliveries d
       ${where}
       ORDER BY scheduled_date DESC, id DESC`,
      values
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get deliveries error:", error);
    res.status(500).json({
      message: "Failed to fetch deliveries",
      error: error.message,
    });
  }
};

// GET /api/vendor-deliveries/summary
exports.getSummary = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'Scheduled')::int AS scheduled,
        COUNT(*) FILTER (WHERE status = 'In transit')::int AS in_transit,
        COUNT(*) FILTER (WHERE status = 'Delivered')::int AS delivered,
        COUNT(*) FILTER (WHERE status = 'Delayed')::int AS delayed
      FROM public.vendor_deliveries
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Delivery summary error:", error);
    res.status(500).json({
      message: "Failed to fetch delivery summary",
      error: error.message,
    });
  }
};

// POST /api/vendor-deliveries
exports.createDelivery = async (req, res) => {
  const {
    po_reference,
    vendor,
    scheduled_date,
    driver,
    vehicle,
  } = req.body;

  if (!po_reference || !vendor || !scheduled_date) {
    return res.status(400).json({
      message: "PO reference, vendor and scheduled date are required",
    });
  }

  const dateMatch =
  typeof scheduled_date === "string"
    ? scheduled_date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    : null;

if (!dateMatch) {
  return res.status(400).json({
    message: "Scheduled date must be in YYYY-MM-DD format, e.g. 2026-10-30",
  });
}

const year = Number(dateMatch[1]);
const month = Number(dateMatch[2]);
const day = Number(dateMatch[3]);

const date = new Date(Date.UTC(year, month - 1, day));

if (
  date.getUTCFullYear() !== year ||
  date.getUTCMonth() !== month - 1 ||
  date.getUTCDate() !== day
) {
  return res.status(400).json({
    message: "Scheduled date is invalid",
  });
}

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const poResult = await client.query(
      `SELECT reference, vendor
       FROM public.purchase_orders
       WHERE reference = $1
       LIMIT 1`,
      [po_reference.trim()]
    );

    if (poResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "PO reference not found in purchase_orders",
      });
    }

    const po = poResult.rows[0];

    if (po.vendor.trim().toLowerCase() !== vendor.trim().toLowerCase()) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Vendor does not match the selected purchase order",
      });
    }

    const existing = await client.query(
      `SELECT id
       FROM public.vendor_deliveries
       WHERE po_reference = $1
         AND status <> 'Cancelled'
       LIMIT 1`,
      [po_reference.trim()]
    );

    if (existing.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "A delivery already exists for this PO reference",
      });
    }

    const trackingNo =
      "TRK-" + Date.now().toString().slice(-8) +
      Math.floor(Math.random() * 10);

    const result = await client.query(
      `INSERT INTO public.vendor_deliveries
        (po_reference, vendor, scheduled_date, driver, vehicle, tracking_no, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'Scheduled')
       RETURNING *`,
      [
        po_reference.trim(),
        po.vendor,
        scheduled_date,
        driver?.trim() || null,
        vehicle?.trim() || null,
        trackingNo,
      ]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Delivery scheduled successfully",
      delivery: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create delivery error:", error);

    res.status(500).json({
      message: "Failed to schedule delivery",
      error: error.message,
    });
  } finally {
    client.release();
  }
};

// PATCH /api/vendor-deliveries/:id/status
exports.updateDeliveryStatus = async (req, res) => {
  const { status } = req.body;
  const { id } = req.params;

  if (!DELIVERY_STATUSES.includes(status)) {
    return res.status(400).json({
      message: "Invalid delivery status",
      allowedStatuses: DELIVERY_STATUSES,
    });
  }

  try {
    const result = await pool.query(
      `UPDATE public.vendor_deliveries
       SET status = $1,
           delivered_date = CASE
             WHEN $1 = 'Delivered'
               THEN COALESCE(delivered_date, CURRENT_DATE)
             ELSE NULL
           END
       WHERE id = $2
       RETURNING *`,
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Delivery not found",
      });
    }

    res.json({
      message: "Delivery status updated successfully",
      delivery: result.rows[0],
    });
  } catch (error) {
    console.error("Update delivery status error:", error);
    res.status(500).json({
      message: "Failed to update delivery status",
      error: error.message,
    });
  }
};

// POST /api/vendor-deliveries/:id/confirm
exports.confirmDelivery = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE public.vendor_deliveries
       SET status = 'Delivered',
           delivered_date = CURRENT_DATE
       WHERE id = $1
         AND status IN ('Scheduled', 'In transit', 'Delayed')
       RETURNING *`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      const existing = await pool.query(
        "SELECT id, status FROM public.vendor_deliveries WHERE id = $1",
        [req.params.id]
      );

      if (existing.rowCount === 0) {
        return res.status(404).json({ message: "Delivery not found" });
      }

      return res.status(400).json({
        message: `Cannot confirm delivery with status '${existing.rows[0].status}'`,
      });
    }

    res.json({
      message: "Delivery confirmed successfully",
      delivery: result.rows[0],
    });
  } catch (error) {
    console.error("Confirm delivery error:", error);
    res.status(500).json({
      message: "Failed to confirm delivery",
      error: error.message,
    });
  }
};

// GET /api/vendor-deliveries/export
exports.exportDeliveries = async (req, res) => {
  try {
    const { status, search } = req.query;
    const conditions = [];
    const values = [];

    if (status && status !== "All statuses") {
      if (!DELIVERY_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid delivery status" });
      }

      values.push(status);
      conditions.push(`status = $${values.length}`);
    }

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(`(
        po_reference ILIKE $${values.length}
        OR vendor ILIKE $${values.length}
        OR vehicle ILIKE $${values.length}
        OR driver ILIKE $${values.length}
        OR tracking_no ILIKE $${values.length}
      )`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const result = await pool.query(
      `SELECT
         po_reference, vendor, scheduled_date, delivered_date,
         driver, vehicle, tracking_no, status
       FROM public.vendor_deliveries
       ${where}
       ORDER BY scheduled_date DESC, id DESC`,
      values
    );

    const columns = [
      "PO",
      "Vendor",
      "Scheduled",
      "Delivered",
      "Driver",
      "Vehicle",
      "Tracking",
      "Status",
    ];

    const escapeCsv = (value) => {
      if (value === null || value === undefined) return "";
      return `"${String(value).replace(/"/g, '""')}"`;
    };

    const lines = result.rows.map((row) =>
      [
        row.po_reference,
        row.vendor,
        row.scheduled_date,
        row.delivered_date,
        row.driver,
        row.vehicle,
        row.tracking_no,
        row.status,
      ].map(escapeCsv).join(",")
    );

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="vendor-deliveries.csv"'
    );

    res.send(
      "\uFEFF" + [columns.map(escapeCsv).join(","), ...lines].join("\r\n")
    );
  } catch (error) {
    console.error("Export deliveries error:", error);
    res.status(500).json({
      message: "Failed to export deliveries",
      error: error.message,
    });
  }
};
