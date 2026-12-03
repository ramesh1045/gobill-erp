const pool = require("../config/db");

const ACTIVITY_TYPES = [
    "Call",
    "Follow-up",
    "Meeting",
    "Deal Closure",
    "Feature Request"
];

const DATE_RANGES = [
    "Today",
    "This week",
    "This month",
    "This quarter",
    "This year",
    "All time"
];

const CALL_TYPES = ["Outgoing", "Incoming", "Missed"];

const OUTCOMES = [
    "Connected",
    "Not Answered",
    "Callback Requested",
    "Interested",
    "Not Interested",
    "Follow-up Required"
];

const FIELDS = `
    a.id,
    a.activity_type AS "activityType",
    a.lead_id AS "leadId",
    l.contact_name AS contact,
    l.company,
    l.mobile,
    a.activity_date AS date,
    a.activity_time AS time,
    a.call_type AS "callType",
    a.duration,
    a.outcome,
    a.notes,
    a.next_follow_up AS "nextFollowUp"
`;

function getRange(range) {
    const now = new Date();
    const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    switch (range) {
        case "Today":
            return {
                start,
                end: new Date(start.getTime() + 86400000)
            };

        case "This week": {
            const mondayOffset = (start.getDay() + 6) % 7;
            start.setDate(start.getDate() - mondayOffset);

            const end = new Date(start);
            end.setDate(end.getDate() + 7);

            return { start, end };
        }

        case "This month":
            return {
                start: new Date(now.getFullYear(), now.getMonth(), 1),
                end: new Date(now.getFullYear(), now.getMonth() + 1, 1)
            };

        case "This quarter": {
            const month = Math.floor(now.getMonth() / 3) * 3;

            return {
                start: new Date(now.getFullYear(), month, 1),
                end: new Date(now.getFullYear(), month + 3, 1)
            };
        }

        case "This year":
            return {
                start: new Date(now.getFullYear(), 0, 1),
                end: new Date(now.getFullYear() + 1, 0, 1)
            };

        case "All time":
        case undefined:
        case "":
            return null;

        default:
            return { invalid: true };
    }
}

function buildFilters(query) {
    const conditions = [];
    const values = [];

    function add(sql, value) {
        values.push(value);
        conditions.push(sql.replace("?", `$${values.length}`));
    }

    const search = String(query.search || "").trim();

    if (search) {
        values.push(`%${search}%`);
        const p = `$${values.length}`;

        conditions.push(`(
            l.contact_name ILIKE ${p}
            OR l.company ILIKE ${p}
            OR l.mobile ILIKE ${p}
            OR a.notes ILIKE ${p}
            OR a.activity_type ILIKE ${p}
            OR a.outcome ILIKE ${p}
        )`);
    }

    const type = String(query.type || "All").trim();

    if (type !== "All") {
        if (!ACTIVITY_TYPES.includes(type)) {
            return { error: "Invalid activity type." };
        }

        add("a.activity_type = ?", type);
    }

    const range = getRange(query.range || "This month");

    if (range?.invalid) {
        return { error: "Invalid date range." };
    }

    if (range) {
        values.push(range.start);
        conditions.push(`a.activity_date >= $${values.length}`);

        values.push(range.end);
        conditions.push(`a.activity_date < $${values.length}`);
    }

    return {
        where: conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "",
        values
    };
}

function validate(body) {
    if (!ACTIVITY_TYPES.includes(body.activityType)) {
        return "Invalid activity type.";
    }

    const leadId = Number(body.leadId);

    if (!Number.isInteger(leadId) || leadId < 1) {
        return "Customer / lead is required.";
    }

    if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
        return "Valid date is required.";
    }

    const parsedDate = new Date(`${body.date}T00:00:00Z`);

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== body.date
    ) {
        return "Valid date is required.";
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.time || "")) {
        return "Valid time in HH:MM format is required.";
    }

    if (body.activityType === "Call" && !CALL_TYPES.includes(body.callType)) {
        return "Valid call type is required.";
    }

    if (!OUTCOMES.includes(body.outcome)) {
        return "Invalid outcome.";
    }

    if (!String(body.notes || "").trim()) {
        return "Notes are required.";
    }

    if (body.duration && !/^\d{2}:\d{2}$/.test(body.duration)) {
        return "Duration must use mm:ss format.";
    }

    if (body.nextFollowUp) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body.nextFollowUp)) {
            return "Next follow-up must use YYYY-MM-DD format.";
        }

        const date = new Date(`${body.nextFollowUp}T00:00:00Z`);

        if (
            Number.isNaN(date.getTime()) ||
            date.toISOString().slice(0, 10) !== body.nextFollowUp
        ) {
            return "Next follow-up must be a valid date.";
        }
    }

    return null;
}

function csvCell(value) {
    const text = value === null || value === undefined
        ? ""
        : String(value);

    return `"${text.replace(/"/g, '""')}"`;
}

async function getActivityRows(filters) {
    return pool.query(
        `
        SELECT ${FIELDS}
        FROM staff_call_activities a
        INNER JOIN staff_leads l ON l.id = a.lead_id
        ${filters.where}
        ORDER BY a.activity_date DESC, a.activity_time DESC, a.id DESC
        `,
        filters.values
    );
}

// GET /api/calllogs
exports.getCallLogs = async (req, res) => {
    try {
        const filters = buildFilters(req.query);

        if (filters.error) {
            return res.status(400).json({ message: filters.error });
        }

        const result = await getActivityRows(filters);

        return res.json({
            filters: {
                search: req.query.search || "",
                type: req.query.type || "All",
                range: req.query.range || "This month"
            },
            activities: result.rows
        });
    } catch (error) {
        console.error("Get call logs error:", error);

        return res.status(500).json({
            message: "Failed to load Calls & Activity."
        });
    }
};

// GET /api/calllogs/options
exports.getOptions = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                id,
                contact_name AS "contactName",
                company,
                mobile
            FROM staff_leads
            ORDER BY contact_name ASC
        `);

        return res.json({
            activityTypes: ACTIVITY_TYPES,
            callTypes: CALL_TYPES,
            outcomes: OUTCOMES,
            dateRanges: DATE_RANGES,
            customers: result.rows.map((row) => ({
                id: row.id,
                name: row.contactName,
                company: row.company,
                mobile: row.mobile,
                label: `${row.contactName} - ${row.company}`
            }))
        });
    } catch (error) {
        console.error("Call log options error:", error);

        return res.status(500).json({
            message: "Failed to load activity options."
        });
    }
};

// POST /api/calllogs
exports.createCallLog = async (req, res) => {
    try {
        const message = validate(req.body);

        if (message) {
            return res.status(400).json({ message });
        }

        const {
            activityType,
            leadId,
            date,
            time,
            callType,
            duration,
            outcome,
            nextFollowUp,
            notes
        } = req.body;

        const lead = await pool.query(
            "SELECT id FROM staff_leads WHERE id = $1",
            [Number(leadId)]
        );

        if (!lead.rows.length) {
            return res.status(400).json({
                message: "Selected customer / lead was not found."
            });
        }

        const result = await pool.query(
            `
            INSERT INTO staff_call_activities (
                activity_type,
                lead_id,
                activity_date,
                activity_time,
                call_type,
                duration,
                outcome,
                next_follow_up,
                notes
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            RETURNING id
            `,
            [
                activityType,
                Number(leadId),
                date,
                time,
                activityType === "Call" ? callType : null,
                activityType === "Call" ? (duration || null) : null,
                outcome,
                nextFollowUp || null,
                notes.trim()
            ]
        );

        return res.status(201).json({
            message: "Activity created successfully.",
            id: result.rows[0].id
        });
    } catch (error) {
        console.error("Create call log error:", error);

        return res.status(500).json({
            message: "Failed to save activity."
        });
    }
};

// GET /api/calllogs/:id
exports.getCallLogById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ message: "Invalid activity ID." });
        }

        const result = await pool.query(
            `
            SELECT ${FIELDS}
            FROM staff_call_activities a
            INNER JOIN staff_leads l ON l.id = a.lead_id
            WHERE a.id = $1
            `,
            [id]
        );

        if (!result.rows.length) {
            return res.status(404).json({ message: "Activity not found." });
        }

        return res.json(result.rows[0]);
    } catch (error) {
        console.error("Get call log error:", error);

        return res.status(500).json({
            message: "Failed to load activity."
        });
    }
};

// PUT /api/calllogs/:id
exports.updateCallLog = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ message: "Invalid activity ID." });
        }

        const message = validate(req.body);

        if (message) {
            return res.status(400).json({ message });
        }

        const {
            activityType,
            leadId,
            date,
            time,
            callType,
            duration,
            outcome,
            nextFollowUp,
            notes
        } = req.body;

        const lead = await pool.query(
            "SELECT id FROM staff_leads WHERE id = $1",
            [Number(leadId)]
        );

        if (!lead.rows.length) {
            return res.status(400).json({
                message: "Selected customer / lead was not found."
            });
        }

        const result = await pool.query(
            `
            UPDATE staff_call_activities
            SET
                activity_type = $1,
                lead_id = $2,
                activity_date = $3,
                activity_time = $4,
                call_type = $5,
                duration = $6,
                outcome = $7,
                next_follow_up = $8,
                notes = $9,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $10
            RETURNING id
            `,
            [
                activityType,
                Number(leadId),
                date,
                time,
                activityType === "Call" ? callType : null,
                activityType === "Call" ? (duration || null) : null,
                outcome,
                nextFollowUp || null,
                notes.trim(),
                id
            ]
        );

        if (!result.rows.length) {
            return res.status(404).json({ message: "Activity not found." });
        }

        return res.json({ message: "Activity updated successfully." });
    } catch (error) {
        console.error("Update call log error:", error);

        return res.status(500).json({
            message: "Failed to update activity."
        });
    }
};

// GET /api/calllogs/export?format=csv|xls
exports.exportCallLogs = async (req, res) => {
    try {
        const filters = buildFilters(req.query);

        if (filters.error) {
            return res.status(400).json({ message: filters.error });
        }

        const result = await getActivityRows(filters);

        const columns = [
            "TYPE",
            "CONTACT",
            "DATE / TIME",
            "CALL",
            "OUTCOME",
            "NOTES",
            "NEXT FOLLOW-UP"
        ];

        const lines = [
            columns,
            ...result.rows.map((row) => [
                row.activityType,
                `${row.contact} - ${row.company}`,
                `${row.date} ${row.time}`,
                row.callType
                    ? `${row.callType} ${row.duration || ""}`.trim()
                    : "",
                row.outcome,
                row.notes,
                row.nextFollowUp
            ])
        ];

        if (req.query.format === "xls") {
            const htmlRows = lines.map((line) =>
                `<tr>${line.map((value) =>
                    `<td>${String(value ?? "").replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;")}</td>`
                ).join("")}</tr>`
            ).join("");

            res.setHeader("Content-Type", "application/vnd.ms-excel; charset=utf-8");
            res.setHeader(
                "Content-Disposition",
                'attachment; filename="calls-activity.xls"'
            );

            return res.send(
                `<html><meta charset="utf-8"><table border="1">${htmlRows}</table></html>`
            );
        }

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="calls-activity.csv"'
        );

        return res.send(
            "\uFEFF" +
            lines.map((line) => line.map(csvCell).join(",")).join("\r\n")
        );
    } catch (error) {
        console.error("Export call logs error:", error);

        return res.status(500).json({
            message: "Failed to export Calls & Activity."
        });
    }
};
