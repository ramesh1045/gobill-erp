const pool = require("../config/db");

const STAGES = [
    "New Lead",
    "Contacted",
    "Follow-up",
    "Negotiation",
    "Closed Won",
    "Closed Lost"
];

const DATE_RANGES = [
    "Today",
    "This week",
    "This month",
    "This quarter",
    "This year",
    "All time"
];

function getDateRange(range) {
    const now = new Date();
    const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    switch (range) {
        case "Today":
            return { start, end: new Date(start.getTime() + 86400000) };

        case "This week": {
            const day = start.getDay();
            const daysFromMonday = (day + 6) % 7;
            start.setDate(start.getDate() - daysFromMonday);

            const end = new Date(start);
            end.setDate(end.getDate() + 7);

            return { start, end };
        }

        case "This month": {
            const first = new Date(
                now.getFullYear(),
                now.getMonth(),
                1
            );

            const end = new Date(
                now.getFullYear(),
                now.getMonth() + 1,
                1
            );

            return { start: first, end };
        }

        case "This quarter": {
            const quarterMonth = Math.floor(now.getMonth() / 3) * 3;

            const first = new Date(
                now.getFullYear(),
                quarterMonth,
                1
            );

            const end = new Date(
                now.getFullYear(),
                quarterMonth + 3,
                1
            );

            return { start: first, end };
        }

        case "This year": {
            const first = new Date(now.getFullYear(), 0, 1);
            const end = new Date(now.getFullYear() + 1, 0, 1);

            return { start: first, end };
        }

        case "All time":
        case undefined:
        case "":
            return null;

        default:
            return { invalid: true };
    }
}

function buildFilters(query, includeDateRange = true) {
    const conditions = [];
    const values = [];

    function addCondition(sql, value) {
        values.push(value);
        conditions.push(sql.replace("?", `$${values.length}`));
    }

    const search = String(query.search || "").trim();

    if (search) {
        values.push(`%${search}%`);
        const p = `$${values.length}`;

        conditions.push(`(
            lead_code ILIKE ${p}
            OR contact_name ILIKE ${p}
            OR company ILIKE ${p}
            OR mobile ILIKE ${p}
            OR COALESCE(email, '') ILIKE ${p}
            OR COALESCE(source, '') ILIKE ${p}
        )`);
    }

    const stage = String(query.stage || "All").trim();

    if (stage !== "All") {
        if (!STAGES.includes(stage)) {
            return { error: "Invalid stage filter." };
        }

        addCondition("stage = ?", stage);
    }

    if (includeDateRange) {
        const range = String(query.range || "All time").trim();

        if (!DATE_RANGES.includes(range)) {
            return { error: "Invalid date range." };
        }

        const dateRange = getDateRange(range);

        if (dateRange?.invalid) {
            return { error: "Invalid date range." };
        }

        if (dateRange) {
            values.push(dateRange.start);
            conditions.push(`created_at >= $${values.length}`);

            values.push(dateRange.end);
            conditions.push(`created_at < $${values.length}`);
        }
    }

    return {
        where: conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "",
        values
    };
}

function escapeCsv(value) {
    const text = value === null || value === undefined
        ? ""
        : String(value);

    return `"${text.replace(/"/g, '""')}"`;
}

function validateLead(body) {
    if (!String(body.contactName || "").trim()) {
        return "Contact name is required.";
    }

    if (!String(body.company || "").trim()) {
        return "Company is required.";
    }

    if (!String(body.mobile || "").trim()) {
        return "Mobile is required.";
    }

    if (!STAGES.includes(body.stage || "New Lead")) {
        return "Invalid stage.";
    }

    if (
        body.dealValue !== undefined &&
        body.dealValue !== null &&
        body.dealValue !== "" &&
        (!Number.isFinite(Number(body.dealValue)) ||
            Number(body.dealValue) < 0)
    ) {
        return "Deal value must be a valid non-negative amount.";
    }

    if (body.nextFollowUp) {
        const date = new Date(`${body.nextFollowUp}T00:00:00`);

        if (
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== body.nextFollowUp
        ) {
            return "Next follow-up must be a valid date.";
        }
    }

    return null;
}

const LEAD_FIELDS = `
    id,
    lead_code AS "leadId",
    contact_name AS "contactName",
    company,
    mobile,
    email,
    source,
    deal_value AS "dealValue",
    next_follow_up AS "nextFollowUp",
    stage,
    remarks,
    created_at AS "createdAt",
    updated_at AS "updatedAt"
`;

exports.getLeads = async (req, res) => {
    try {
        const filters = buildFilters(req.query);

        if (filters.error) {
            return res.status(400).json({
                message: filters.error
            });
        }

        const leadsResult = await pool.query(
            `
            SELECT ${LEAD_FIELDS}
            FROM staff_leads
            ${filters.where}
            ORDER BY id DESC
            `,
            filters.values
        );

        const summaryResult = await pool.query(`
            SELECT
                COUNT(*) FILTER (
                    WHERE stage = 'New Lead'
                )::INTEGER AS "newLead",

                COUNT(*) FILTER (
                    WHERE stage = 'Contacted'
                )::INTEGER AS "contacted",

                COUNT(*) FILTER (
                    WHERE stage = 'Follow-up'
                )::INTEGER AS "followUp",

                COUNT(*) FILTER (
                    WHERE stage = 'Negotiation'
                )::INTEGER AS "negotiation",

                COUNT(*) FILTER (
                    WHERE stage = 'Closed Won'
                )::INTEGER AS "closedWon",

                COUNT(*) FILTER (
                    WHERE stage = 'Closed Lost'
                )::INTEGER AS "closedLost"
            FROM staff_leads
        `);

        return res.json({
            summary: summaryResult.rows[0],
            filters: {
                search: req.query.search || "",
                stage: req.query.stage || "All",
                range: req.query.range || "All time"
            },
            leads: leadsResult.rows
        });
    } catch (error) {
        console.error("Get leads error:", error);

        return res.status(500).json({
            message: "Failed to load leads."
        });
    }
};

exports.createLead = async (req, res) => {
    try {
        const errorMessage = validateLead(req.body);

        if (errorMessage) {
            return res.status(400).json({
                message: errorMessage
            });
        }

        const {
            contactName,
            company,
            mobile,
            email,
            source,
            stage,
            dealValue,
            nextFollowUp,
            remarks
        } = req.body;

        const result = await pool.query(
            `
            INSERT INTO staff_leads (
                contact_name,
                company,
                mobile,
                email,
                source,
                stage,
                deal_value,
                next_follow_up,
                remarks
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING ${LEAD_FIELDS}
            `,
            [
                contactName.trim(),
                company.trim(),
                mobile.trim(),
                email?.trim() || null,
                source?.trim() || null,
                stage || "New Lead",
                dealValue === "" || dealValue === undefined ||
                    dealValue === null
                    ? null
                    : Number(dealValue),
                nextFollowUp || null,
                remarks?.trim() || null
            ]
        );

        return res.status(201).json({
            message: "Lead created successfully.",
            lead: result.rows[0]
        });
    } catch (error) {
        console.error("Create lead error:", error);

        return res.status(500).json({
            message: "Failed to create lead."
        });
    }
};

exports.getLeadById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                message: "Invalid lead ID."
            });
        }

        const result = await pool.query(
            `
            SELECT ${LEAD_FIELDS}
            FROM staff_leads
            WHERE id = $1
            `,
            [id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: "Lead not found."
            });
        }

        return res.json(result.rows[0]);
    } catch (error) {
        console.error("Get lead details error:", error);

        return res.status(500).json({
            message: "Failed to load lead details."
        });
    }
};

exports.updateLead = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                message: "Invalid lead ID."
            });
        }

        const errorMessage = validateLead(req.body);

        if (errorMessage) {
            return res.status(400).json({
                message: errorMessage
            });
        }

        const {
            contactName,
            company,
            mobile,
            email,
            source,
            stage,
            dealValue,
            nextFollowUp,
            remarks
        } = req.body;

        const result = await pool.query(
            `
            UPDATE staff_leads
            SET
                contact_name = $1,
                company = $2,
                mobile = $3,
                email = $4,
                source = $5,
                stage = $6,
                deal_value = $7,
                next_follow_up = $8,
                remarks = $9,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $10
            RETURNING ${LEAD_FIELDS}
            `,
            [
                contactName.trim(),
                company.trim(),
                mobile.trim(),
                email?.trim() || null,
                source?.trim() || null,
                stage || "New Lead",
                dealValue === "" || dealValue === undefined ||
                    dealValue === null
                    ? null
                    : Number(dealValue),
                nextFollowUp || null,
                remarks?.trim() || null,
                id
            ]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: "Lead not found."
            });
        }

        return res.json({
            message: "Lead updated successfully.",
            lead: result.rows[0]
        });
    } catch (error) {
        console.error("Update lead error:", error);

        return res.status(500).json({
            message: "Failed to update lead."
        });
    }
};

exports.updateLeadStage = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { stage } = req.body;

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({
                message: "Invalid lead ID."
            });
        }

        if (!STAGES.includes(stage)) {
            return res.status(400).json({
                message: "Invalid stage."
            });
        }

        const result = await pool.query(
            `
            UPDATE staff_leads
            SET stage = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING ${LEAD_FIELDS}
            `,
            [stage, id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                message: "Lead not found."
            });
        }

        return res.json({
            message: "Lead stage updated successfully.",
            lead: result.rows[0]
        });
    } catch (error) {
        console.error("Update lead stage error:", error);

        return res.status(500).json({
            message: "Failed to update lead stage."
        });
    }
};

exports.exportLeads = async (req, res) => {
    try {
        const filters = buildFilters(req.query);

        if (filters.error) {
            return res.status(400).json({
                message: filters.error
            });
        }

        const result = await pool.query(
            `
            SELECT ${LEAD_FIELDS}
            FROM staff_leads
            ${filters.where}
            ORDER BY id DESC
            `,
            filters.values
        );

        const columns = [
            "Lead",
            "Contact name",
            "Company",
            "Mobile",
            "Email",
            "Source",
            "Value",
            "Next follow-up",
            "Stage",
            "Remarks"
        ];

        const lines = [
            columns.map(escapeCsv).join(","),
            ...result.rows.map((lead) =>
                [
                    lead.leadId,
                    lead.contactName,
                    lead.company,
                    lead.mobile,
                    lead.email,
                    lead.source,
                    lead.dealValue,
                    lead.nextFollowUp,
                    lead.stage,
                    lead.remarks
                ].map(escapeCsv).join(",")
            )
        ];

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="leads.csv"'
        );

        return res.send("\uFEFF" + lines.join("\r\n"));
    } catch (error) {
        console.error("Export leads error:", error);

        return res.status(500).json({
            message: "Failed to export leads."
        });
    }
};