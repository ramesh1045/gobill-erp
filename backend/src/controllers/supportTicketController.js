const pool = require("../config/db");

// Admin and Staff work every ticket; everyone else sees only the tickets they raised.
const seesAllTickets = (user) => ["Admin", "Staff"].includes(user?.role);


// GET SUPPORT TICKETS
exports.getSupportTickets = async (req, res) => {
    try {
        const {
            search = "",
            status = "",
            priority = "",
            period = ""
        } = req.query;

        const conditions = [];
        const values = [];
        let paramIndex = 1;

        if (!seesAllTickets(req.user)) {
            conditions.push(`created_by = $${paramIndex}`);
            values.push(req.user.id);
            paramIndex++;
        }


        // SEARCH TICKETS
        if (search.trim() !== "") {
            conditions.push(`
                (
                    ticket ILIKE $${paramIndex}
                    OR subject ILIKE $${paramIndex}
                    OR category ILIKE $${paramIndex}
                )
            `);

            values.push(`%${search.trim()}%`);
            paramIndex++;
        }


        // STATUS FILTER
        if (status.trim() !== "") {

            const allowedStatuses = [
                "Open",
                "In Progress",
                "Waiting on You",
                "Resolved",
                "Closed"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid status."
                });
            }

            conditions.push(
                `status = $${paramIndex}`
            );

            values.push(status);
            paramIndex++;
        }


        // PRIORITY FILTER
        if (priority.trim() !== "") {

            const allowedPriorities = [
                "Low",
                "Medium",
                "High",
                "Critical"
            ];

            if (!allowedPriorities.includes(priority)) {
                return res.status(400).json({
                    message: "Invalid priority."
                });
            }

            conditions.push(
                `priority = $${paramIndex}`
            );

            values.push(priority);
            paramIndex++;
        }


        // DATE FILTER
        if (period === "today") {

            conditions.push(`
                updated >= CURRENT_DATE
                AND updated < CURRENT_DATE + INTERVAL '1 day'
            `);

        } else if (period === "this_week") {

            conditions.push(`
                updated >= date_trunc('week', CURRENT_DATE)
                AND updated < date_trunc('week', CURRENT_DATE) + INTERVAL '1 week'
            `);

        } else if (period === "this_month") {

            conditions.push(`
                updated >= date_trunc('month', CURRENT_DATE)
                AND updated < date_trunc('month', CURRENT_DATE) + INTERVAL '1 month'
            `);

        } else if (period === "this_quarter") {

            conditions.push(`
                updated >= date_trunc('quarter', CURRENT_DATE)
                AND updated < date_trunc('quarter', CURRENT_DATE) + INTERVAL '3 months'
            `);

        } else if (period === "this_year") {

            conditions.push(`
                updated >= date_trunc('year', CURRENT_DATE)
                AND updated < date_trunc('year', CURRENT_DATE) + INTERVAL '1 year'
            `);

        } else if (
            period !== "" &&
            period !== "all"
        ) {

            return res.status(400).json({
                message: "Invalid period."
            });
        }


        let query = `
            SELECT
                id,
                ticket,
                subject,
                category,
                priority,
                related_software_module,
                description,
                updated,
                status
            FROM support_tickets
        `;


        if (conditions.length > 0) {
            query += `
                WHERE ${conditions.join(" AND ")}
            `;
        }


        query += `
            ORDER BY updated DESC
        `;


        const result = await pool.query(
            query,
            values
        );


        res.status(200).json(result.rows);

    } catch (error) {

        console.error(
            "Get support tickets error:",
            error
        );

        res.status(500).json({
            message: "Failed to fetch support tickets."
        });
    }
};



// GET SUPPORT TICKET BY ID
exports.getSupportTicketById = async (req, res) => {
    try {

        const { id } = req.params;


        const result = await pool.query(
            `
            SELECT
                id,
                ticket,
                subject,
                category,
                priority,
                related_software_module,
                description,
                updated,
                status
            FROM support_tickets
            WHERE id = $1
              AND ($2::boolean OR created_by = $3)
            `,
            [id, seesAllTickets(req.user), req.user.id]
        );


        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Support ticket not found."
            });
        }


        res.status(200).json(
            result.rows[0]
        );

    } catch (error) {

        console.error(
            "Get support ticket error:",
            error
        );

        res.status(500).json({
            message: "Failed to fetch support ticket."
        });
    }
};



// CREATE SUPPORT TICKET
exports.createSupportTicket = async (req, res) => {
    try {

        const {
            subject,
            category,
            priority,
            relatedSoftwareModule,
            description
        } = req.body;


        // SUBJECT
        if (!subject || !subject.trim()) {
            return res.status(400).json({
                message: "Subject is required."
            });
        }


        // CATEGORY
        const allowedCategories = [
            "Technical",
            "Billing",
            "Licensing",
            "Reports",
            "Customisation",
            "Backup",
            "Other"
        ];


        if (!category) {
            return res.status(400).json({
                message: "Category is required."
            });
        }


        if (!allowedCategories.includes(category)) {
            return res.status(400).json({
                message: "Invalid category."
            });
        }


        // PRIORITY
        const allowedPriorities = [
            "Low",
            "Medium",
            "High",
            "Critical"
        ];


        if (!priority) {
            return res.status(400).json({
                message: "Priority is required."
            });
        }


        if (!allowedPriorities.includes(priority)) {
            return res.status(400).json({
                message: "Invalid priority."
            });
        }


        // DESCRIPTION
        if (!description || !description.trim()) {
            return res.status(400).json({
                message: "Description & supporting information is required."
            });
        }


        // GENERATE TICKET NUMBER
        const lastTicket = await pool.query(`
            SELECT ticket
            FROM support_tickets
            WHERE ticket LIKE 'TKT-%'
            ORDER BY id DESC
            LIMIT 1
        `);


        let ticketNumber = 4820;


        if (lastTicket.rows.length > 0) {

            const lastNumber = parseInt(
                lastTicket.rows[0].ticket.replace(
                    "TKT-",
                    ""
                ),
                10
            );

            if (!isNaN(lastNumber)) {
                ticketNumber = lastNumber;
            }
        }


        ticketNumber++;


        const ticket = `TKT-${ticketNumber}`;


        const result = await pool.query(
            `
            INSERT INTO support_tickets
            (
                ticket,
                subject,
                category,
                priority,
                related_software_module,
                description,
                updated,
                status,
                created_by
            )
            VALUES
            (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                CURRENT_TIMESTAMP,
                'Open',
                $7
            )
            RETURNING
                id,
                ticket,
                subject,
                category,
                priority,
                related_software_module,
                description,
                updated,
                status
            `,
            [
                ticket,
                subject.trim(),
                category,
                priority,
                relatedSoftwareModule || null,
                description.trim(),
                req.user.id
            ]
        );


        res.status(201).json({
            message: "Support ticket created successfully.",
            ticket: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Create support ticket error:",
            error
        );

        res.status(500).json({
            message: "Failed to create support ticket."
        });
    }
};