const pool = require("../config/db");

const STATUSES = [
  "Planned",
  "In Progress",
  "Completed",
  "On Hold",
  "Cancelled"
];

const QUALITY_STATUSES = ["Passed", "Rejected", "Pending"];

const CONFIG = {
  orders: {
    table: "production_orders",
    fields: [
      "order_number",
      "product_name",
      "quantity",
      "order_date",
      "due_date",
      "status",
      "notes"
    ],
    required: [
      "order_number",
      "product_name",
      "quantity",
      "order_date"
    ],
    dates: ["order_date", "due_date"],
    numeric: ["quantity"],
    statuses: STATUSES
  },

  bom: {
    table: "production_bom",
    fields: [
      "bom_number",
      "product_name",
      "material_name",
      "quantity",
      "unit",
      "notes"
    ],
    required: [
      "bom_number",
      "product_name",
      "material_name",
      "quantity"
    ],
    dates: [],
    numeric: ["quantity"]
  },

  rawMaterials: {
    table: "production_raw_materials",
    fields: [
      "material_name",
      "material_code",
      "quantity",
      "unit",
      "reorder_level",
      "warehouse_name",
      "status"
    ],
    required: ["material_name", "quantity"],
    dates: [],
    numeric: ["quantity", "reorder_level"]
  },

  workOrders: {
    table: "production_work_orders",
    fields: [
      "work_order_number",
      "production_order_id",
      "product_name",
      "quantity",
      "assigned_team",
      "start_date",
      "end_date",
      "status",
      "notes"
    ],
    required: [
      "work_order_number",
      "product_name",
      "quantity",
      "assigned_team",
      "start_date",
      "end_date"
    ],
    dates: ["start_date", "end_date"],
    numeric: ["quantity", "production_order_id"],
    statuses: STATUSES
  },

  planning: {
    table: "production_plans",
    fields: [
      "product_name",
      "target_quantity",
      "start_date",
      "end_date",
      "assigned_team",
      "status"
    ],
    required: [
      "product_name",
      "target_quantity",
      "start_date",
      "end_date",
      "assigned_team",
      "status"
    ],
    dates: ["start_date", "end_date"],
    numeric: ["target_quantity"],
    statuses: STATUSES
  },

  finishedGoods: {
    table: "production_finished_goods",
    fields: [
      "product_name",
      "quantity",
      "batch_no",
      "production_date",
      "quality_status"
    ],
    required: [
      "product_name",
      "quantity",
      "batch_no",
      "production_date",
      "quality_status"
    ],
    dates: ["production_date"],
    numeric: ["quantity"],
    statuses: QUALITY_STATUSES
  }
};

function sendError(res, error) {
  console.error("Production API error:", error);

  if (error.code === "23505") {
    return res.status(409).json({
      message: "This record already exists."
    });
  }

  if (error.code === "23503") {
    return res.status(400).json({
      message: "Referenced production order does not exist."
    });
  }

  if (error.code === "23514" || error.code === "22P02") {
    return res.status(400).json({
      message: "Invalid field value."
    });
  }

  return res.status(500).json({
    message: "Production operation failed."
  });
}

function validateBody(config, body, partial = false) {
  for (const field of config.required) {
    if (
      !partial &&
      (body[field] === undefined ||
        body[field] === null ||
        String(body[field]).trim() === "")
    ) {
      return `${field} is required.`;
    }
  }

  for (const field of config.fields) {
    if (body[field] === undefined || body[field] === null) {
      continue;
    }

    if (config.numeric.includes(field)) {
      if (body[field] === "" && !config.required.includes(field)) {
        continue;
      }

      const value = Number(body[field]);

      if (!Number.isFinite(value)) {
        return `${field} must be a valid number.`;
      }

      if (
        field !== "production_order_id" &&
        field !== "reorder_level" &&
        value <= 0 &&
        config.required.includes(field)
      ) {
        return `${field} must be greater than zero.`;
      }

      if (
        (field === "production_order_id" ||
          field === "reorder_level") &&
        value < 0
      ) {
        return `${field} cannot be negative.`;
      }
    }

    if (config.dates.includes(field) && body[field] !== "") {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(String(body[field])) ||
        Number.isNaN(Date.parse(`${body[field]}T00:00:00Z`))
      ) {
        return `${field} must use YYYY-MM-DD format.`;
      }
    }
  }

  if (
    config.statuses &&
    body.status !== undefined &&
    !config.statuses.includes(body.status)
  ) {
    return `Invalid status. Allowed values: ${config.statuses.join(", ")}`;
  }

  if (
    config === CONFIG.finishedGoods &&
    body.quality_status !== undefined &&
    !QUALITY_STATUSES.includes(body.quality_status)
  ) {
    return `quality_status must be Passed, Rejected, or Pending.`;
  }

  if (
    config.fields.includes("start_date") &&
    body.start_date &&
    body.end_date &&
    body.end_date < body.start_date
  ) {
    return "End date cannot be before start date.";
  }

  return null;
}

function makeCrud(config) {
  return {
    list: async (req, res) => {
      try {
        const { search = "", status = "" } = req.query;
        const values = [];
        const conditions = [];

        if (search.trim()) {
          values.push(`%${search.trim()}%`);
          const n = values.length;

          const searchable = config.fields.filter((field) =>
            [
              "order_number",
              "product_name",
              "material_name",
              "material_code",
              "bom_number",
              "work_order_number",
              "assigned_team",
              "batch_no",
              "warehouse_name"
            ].includes(field)
          );

          if (searchable.length) {
            conditions.push(
              `(${searchable
                .map((field) => `${field}::text ILIKE $${n}`)
                .join(" OR ")})`
            );
          } else {
            values.pop();
          }
        }

        const statusField =
          config === CONFIG.finishedGoods
            ? "quality_status"
            : "status";

        if (status && config.fields.includes(statusField)) {
          values.push(status);
          conditions.push(`${statusField} = $${values.length}`);
        }

        const where = conditions.length
          ? `WHERE ${conditions.join(" AND ")}`
          : "";

        const result = await pool.query(
          `SELECT * FROM ${config.table} ${where} ORDER BY id DESC`,
          values
        );

        return res.json({
          success: true,
          count: result.rows.length,
          data: result.rows
        });
      } catch (error) {
        return sendError(res, error);
      }
    },

    getById: async (req, res) => {
      try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ message: "Invalid record ID." });
        }

        const result = await pool.query(
          `SELECT * FROM ${config.table} WHERE id = $1`,
          [id]
        );

        if (!result.rows.length) {
          return res.status(404).json({ message: "Record not found." });
        }

        return res.json(result.rows[0]);
      } catch (error) {
        return sendError(res, error);
      }
    },

    create: async (req, res) => {
      try {
        const errorMessage = validateBody(config, req.body);

        if (errorMessage) {
          return res.status(400).json({ message: errorMessage });
        }

        const fields = config.fields;
        const values = fields.map((field) => {
          const value = req.body[field];

          return value === "" && !config.required.includes(field)
            ? null
            : value === undefined
              ? null
              : value;
        });

        const placeholders = fields.map((_, index) => `$${index + 1}`);

        const result = await pool.query(
          `INSERT INTO ${config.table} (${fields.join(", ")})
           VALUES (${placeholders.join(", ")})
           RETURNING *`,
          values
        );

        return res.status(201).json({
          message: "Record created successfully.",
          data: result.rows[0]
        });
      } catch (error) {
        return sendError(res, error);
      }
    },

    update: async (req, res) => {
      try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ message: "Invalid record ID." });
        }

        const errorMessage = validateBody(config, req.body, true);

        if (errorMessage) {
          return res.status(400).json({ message: errorMessage });
        }

        const fields = config.fields.filter(
          (field) => req.body[field] !== undefined
        );

        if (!fields.length) {
          return res.status(400).json({
            message: "Provide at least one field to update."
          });
        }

        const values = fields.map((field) =>
          req.body[field] === "" ? null : req.body[field]
        );

        const assignments = fields.map(
          (field, index) => `${field} = $${index + 1}`
        );

        if (
          config.table === "production_orders" ||
          config.table === "production_plans"
        ) {
          assignments.push("updated_at = NOW()");
        }

        values.push(id);

        const result = await pool.query(
          `UPDATE ${config.table}
           SET ${assignments.join(", ")}
           WHERE id = $${values.length}
           RETURNING *`,
          values
        );

        if (!result.rows.length) {
          return res.status(404).json({ message: "Record not found." });
        }

        return res.json({
          message: "Record updated successfully.",
          data: result.rows[0]
        });
      } catch (error) {
        return sendError(res, error);
      }
    },

    remove: async (req, res) => {
      try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
          return res.status(400).json({ message: "Invalid record ID." });
        }

        const result = await pool.query(
          `DELETE FROM ${config.table} WHERE id = $1 RETURNING id`,
          [id]
        );

        if (!result.rows.length) {
          return res.status(404).json({ message: "Record not found." });
        }

        return res.json({
          message: "Record deleted successfully.",
          id: result.rows[0].id
        });
      } catch (error) {
        return sendError(res, error);
      }
    }
  };
}

const orders = makeCrud(CONFIG.orders);
const bom = makeCrud(CONFIG.bom);
const rawMaterials = makeCrud(CONFIG.rawMaterials);
const workOrders = makeCrud(CONFIG.workOrders);
const planning = makeCrud(CONFIG.planning);
const finishedGoods = makeCrud(CONFIG.finishedGoods);

async function dashboard(req, res) {
  try {
    const [ordersResult, workResult, materialsResult, goodsResult] =
      await Promise.all([
        pool.query(`
          SELECT COUNT(*)::int AS total
          FROM production_orders
          WHERE status IN ('Planned', 'In Progress')
        `),
        pool.query(`
          SELECT COUNT(*)::int AS total
          FROM production_work_orders
          WHERE status IN ('Planned', 'In Progress')
        `),
        pool.query(`
          SELECT COUNT(*)::int AS total
          FROM production_raw_materials
          WHERE quantity <= reorder_level
        `),
        pool.query(`
          SELECT COALESCE(SUM(quantity), 0) AS total
          FROM production_finished_goods
          WHERE quality_status = 'Passed'
        `)
      ]);

    return res.json({
      activeOrders: ordersResult.rows[0].total,
      workOrders: workResult.rows[0].total,
      rawMaterialsLowStock: materialsResult.rows[0].total,
      finishedGoodsUnits: Number(goodsResult.rows[0].total)
    });
  } catch (error) {
    return sendError(res, error);
  }
}

async function exportProduction(req, res) {
  try {
    const section = String(req.query.section || "orders");

    const exportMap = {
      orders: "production_orders",
      bom: "production_bom",
      rawMaterials: "production_raw_materials",
      workOrders: "production_work_orders",
      planning: "production_plans",
      finishedGoods: "production_finished_goods"
    };

    const table = exportMap[section];

    if (!table) {
      return res.status(400).json({
        message: "Invalid section. Use orders, bom, rawMaterials, workOrders, planning, or finishedGoods."
      });
    }

    const result = await pool.query(`SELECT * FROM ${table} ORDER BY id DESC`);

    const rows = result.rows;

    if (!rows.length) {
      return res.status(200).json({
        message: "No records available to export.",
        data: []
      });
    }

    const columns = Object.keys(rows[0]);

    const csvCell = (value) => {
      if (value === null || value === undefined) return "";

      const str = value instanceof Date ? value.toISOString() : String(value);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csv = [
      columns.map(csvCell).join(","),
      ...rows.map((row) => columns.map((col) => csvCell(row[col])).join(","))
    ].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="production-${section}.csv"`
    );

    return res.send("\uFEFF" + csv);
  } catch (error) {
    return sendError(res, error);
  }
}

module.exports = {
  dashboard,

  getOrders: orders.list,
  getOrderById: orders.getById,
  createOrder: orders.create,
  updateOrder: orders.update,
  deleteOrder: orders.remove,

  getBom: bom.list,
  getBomById: bom.getById,
  createBom: bom.create,
  updateBom: bom.update,
  deleteBom: bom.remove,

  getRawMaterials: rawMaterials.list,
  getRawMaterialById: rawMaterials.getById,
  createRawMaterial: rawMaterials.create,
  updateRawMaterial: rawMaterials.update,
  deleteRawMaterial: rawMaterials.remove,

  getWorkOrders: workOrders.list,
  getWorkOrderById: workOrders.getById,
  createWorkOrder: workOrders.create,
  updateWorkOrder: workOrders.update,
  deleteWorkOrder: workOrders.remove,

  getPlanning: planning.list,
  getPlanById: planning.getById,
  createPlan: planning.create,
  updatePlan: planning.update,
  deletePlan: planning.remove,

  getFinishedGoods: finishedGoods.list,
  getFinishedGoodById: finishedGoods.getById,
  createFinishedGood: finishedGoods.create,
  updateFinishedGood: finishedGoods.update,
  deleteFinishedGood: finishedGoods.remove,

  exportProduction
};