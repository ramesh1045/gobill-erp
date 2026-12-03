
const pool = require("../config/db");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");

function buildStatementSQL() {
  return `
    WITH transactions AS (
      SELECT
        po.vendor,
        po.order_date::date AS date,
        'PO ' || COALESCE(po.status, 'Created') AS type,
        po.reference AS reference,
        COALESCE(po.amount, 0)::numeric AS debit,
        0::numeric AS credit,
        po.id AS source_id,
        'PO'::text AS source_type
      FROM public.purchase_orders po

      UNION ALL

      SELECT
        vp.vendor,
        vp.invoice_date::date AS date,
        'Payment (Paid)'::text AS type,
        vp.reference AS reference,
        0::numeric AS debit,
        COALESCE(vp.paid, 0)::numeric AS credit,
        vp.id AS source_id,
        'PAYMENT'::text AS source_type
      FROM public.vendor_payments vp
      WHERE COALESCE(vp.paid, 0) > 0
    )
  `;
}

function getFilters(query, startIndex = 1) {
  const conditions = [];
  const values = [];

  if (query.vendor && query.vendor !== "All vendors") {
    values.push(query.vendor);
    conditions.push(`vendor = $${startIndex + values.length - 1}`);
  }

  if (query.fromDate) {
    values.push(query.fromDate);
    conditions.push(`date >= $${startIndex + values.length - 1}::date`);
  }

  if (query.toDate) {
    values.push(query.toDate);
    conditions.push(`date <= $${startIndex + values.length - 1}::date`);
  }

  if (query.search && query.search.trim()) {
    values.push(`%${query.search.trim()}%`);
    const n = startIndex + values.length - 1;
    conditions.push(`(reference ILIKE $${n} OR type ILIKE $${n})`);
  }

  return {
    where: conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "",
    values
  };
}

// GET /api/vendor-statements/vendors
exports.getVendors = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT vendor
      FROM (
        SELECT vendor FROM public.purchase_orders
        UNION
        SELECT vendor FROM public.vendor_payments
      ) vendors
      WHERE vendor IS NOT NULL AND TRIM(vendor) <> ''
      ORDER BY vendor
    `);

    res.json(result.rows.map(row => row.vendor));
  } catch (error) {
    console.error("Vendor dropdown error:", error);
    res.status(500).json({
      message: "Failed to load vendor names",
      error: error.message
    });
  }
};

// GET /api/vendor-statements?vendor=Acme%20Traders&fromDate=2026-10-01&toDate=2026-10-31&search=PO
exports.getStatement = async (req, res) => {
  try {
    const { where, values } = getFilters(req.query);

    const sql = `
      ${buildStatementSQL()},
      filtered AS (
        SELECT *
        FROM transactions
        ${where}
      ),
      balances AS (
        SELECT *,
          SUM(debit - credit) OVER (
            PARTITION BY vendor
            ORDER BY date, source_type, source_id
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
          ) AS balance
        FROM filtered
      )
      SELECT
        date, type, reference, debit, credit, balance
      FROM balances
      ORDER BY date, source_type, source_id
    `;

    const result = await pool.query(sql, values);

    const debitTotal = result.rows.reduce(
      (sum, row) => sum + Number(row.debit || 0), 0
    );
    const creditTotal = result.rows.reduce(
      (sum, row) => sum + Number(row.credit || 0), 0
    );

    const overdueResult = await pool.query(`
      SELECT EXISTS (
        SELECT 1
        FROM public.vendor_payments
        WHERE ($1::text IS NULL OR vendor = $1)
          AND due_date < CURRENT_DATE
          AND paid < amount
      ) AS overdue
    `, [req.query.vendor && req.query.vendor !== "All vendors"
      ? req.query.vendor
      : null]);

    res.json({
      summary: {
        debitTotal,
        creditTotal,
        outstandingBalance: debitTotal - creditTotal
      },
      overdue: overdueResult.rows[0].overdue,
      transactions: result.rows
    });
  } catch (error) {
    console.error("Vendor statement error:", error);
    res.status(500).json({
      message: "Failed to load vendor statement",
      error: error.message
    });
  }
};

// GET /api/vendor-statements/export/excel
exports.exportExcel = async (req, res) => {
  try {
    const { where, values } = getFilters(req.query);

    const sql = `
      ${buildStatementSQL()}
      SELECT date, type, reference, debit, credit,
        SUM(debit - credit) OVER (
          PARTITION BY vendor
          ORDER BY date, source_type, source_id
        ) AS balance
      FROM transactions
      ${where}
      ORDER BY date, source_type, source_id
    `;

    const result = await pool.query(sql, values);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Vendor Statement");

    sheet.columns = [
      { header: "Date", key: "date", width: 16 },
      { header: "Type", key: "type", width: 24 },
      { header: "Reference", key: "reference", width: 22 },
      { header: "Debit", key: "debit", width: 16 },
      { header: "Credit", key: "credit", width: 16 },
      { header: "Balance", key: "balance", width: 16 }
    ];

    result.rows.forEach(row => {
      sheet.addRow({
        ...row,
        date: row.date
          ? new Date(row.date).toISOString().slice(0, 10)
          : "",
        debit: Number(row.debit || 0),
        credit: Number(row.credit || 0),
        balance: Number(row.balance || 0)
      });
    });

    sheet.getRow(1).font = { bold: true };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="vendor-statement.xlsx"'
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Vendor statement Excel error:", error);
    res.status(500).json({
      message: "Failed to export Excel",
      error: error.message
    });
  }
};

// GET /api/vendor-statements/export/pdf
exports.exportPDF = async (req, res) => {
  try {
    const { where, values } = getFilters(req.query);

    const sql = `
      ${buildStatementSQL()}
      SELECT date, type, reference, debit, credit,
        SUM(debit - credit) OVER (
          PARTITION BY vendor
          ORDER BY date, source_type, source_id
        ) AS balance
      FROM transactions
      ${where}
      ORDER BY date, source_type, source_id
    `;

    const result = await pool.query(sql, values);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="vendor-statement.pdf"'
    );

    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 30
    });

    doc.pipe(res);
    doc.fontSize(18).text("Vendor Statements", { align: "center" });
    doc.moveDown();

    const columns = [
      { label: "Date", x: 30, width: 85 },
      { label: "Type", x: 115, width: 145 },
      { label: "Reference", x: 260, width: 125 },
      { label: "Debit", x: 385, width: 100 },
      { label: "Credit", x: 485, width: 100 },
      { label: "Balance", x: 585, width: 150 }
    ];

    const drawRow = (cells, bold = false) => {
      if (doc.y > 520) doc.addPage();

      const y = doc.y;
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(9);

      cells.forEach((cell, index) => {
        doc.text(String(cell ?? ""), columns[index].x, y, {
          width: columns[index].width,
          lineBreak: false,
          ellipsis: true
        });
      });

      doc.moveDown(1.5);
    };

    drawRow(columns.map(column => column.label), true);

    result.rows.forEach(row => {
      drawRow([
        row.date ? new Date(row.date).toISOString().slice(0, 10) : "",
        row.type,
        row.reference,
        Number(row.debit || 0).toFixed(2),
        Number(row.credit || 0).toFixed(2),
        Number(row.balance || 0).toFixed(2)
      ]);
    });

    doc.end();
  } catch (error) {
    console.error("Vendor statement PDF error:", error);
    if (!res.headersSent) {
      res.status(500).json({
        message: "Failed to export PDF",
        error: error.message
      });
    }
  }
};
