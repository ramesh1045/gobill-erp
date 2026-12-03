const pool = require("../config/db");

const PLAN_NAMES = [
    "Free",
    "Standard",
    "Premium",
    "Enterprise",
    "Custom"
];

const ADDON_STATUSES = [
    "Draft",
    "Active",
    "Inactive",
    "Requested",
    "Approved",
    "Installed",
    "Expired"
];

const ASSIGNMENT_STATUSES = [
    "Active",
    "Inactive",
    "Expired"
];

const REQUEST_STATUSES = [
    "Pending",
    "Approved",
    "Reviewing",
    "Completed",
    "Rejected"
];

const ACTIVATION_STATUSES = [
    "Not Installed",
    "Installed"
];


// ============================================================
// DASHBOARD
// ============================================================

exports.getDashboard = async (req, res) => {
    try {

        const totals = await pool.query(`
            SELECT
                COUNT(*)::int AS total_addons,

                COUNT(*) FILTER (
                    WHERE status = 'Active'
                )::int AS active_addons,

                COUNT(*) FILTER (
                    WHERE status = 'Inactive'
                )::int AS inactive_addons,

                COUNT(*) FILTER (
                    WHERE status = 'Draft'
                )::int AS draft_addons,

                COUNT(*) FILTER (
                    WHERE status = 'Requested'
                )::int AS requested_addons,

                COUNT(*) FILTER (
                    WHERE status = 'Installed'
                )::int AS installed_addons

            FROM custom_addons
        `);


        const assignments = await pool.query(`
            SELECT
                COUNT(*)::int AS active_assignments,
                COALESCE(
                    SUM(a.price),
                    0
                ) AS total_addon_revenue
            FROM custom_addon_assignments caa
            INNER JOIN custom_addons a
                ON a.id = caa.addon_id
            WHERE caa.status = 'Active'
        `);


        const revenue = await pool.query(`
            SELECT
                a.id,
                a.addon_name,
                a.addon_code,
                COALESCE(
                    COUNT(caa.id),
                    0
                )::int AS assignment_count,
                COALESCE(
                    SUM(a.price),
                    0
                ) AS revenue
            FROM custom_addons a
            LEFT JOIN custom_addon_assignments caa
                ON caa.addon_id = a.id
            GROUP BY
                a.id,
                a.addon_name,
                a.addon_code
            ORDER BY revenue DESC, a.addon_name
        `);


        const lifecycle = await pool.query(`
            SELECT
                status,
                COUNT(*)::int AS count
            FROM custom_addons
            GROUP BY status
            ORDER BY
                CASE status
                    WHEN 'Draft' THEN 1
                    WHEN 'Active' THEN 2
                    WHEN 'Inactive' THEN 3
                    WHEN 'Requested' THEN 4
                    WHEN 'Approved' THEN 5
                    WHEN 'Installed' THEN 6
                    WHEN 'Expired' THEN 7
                    ELSE 8
                END
        `);


        const activity = await pool.query(`
            SELECT
                a.addon_name,
                a.addon_code,
                a.status,
                a.updated_at
            FROM custom_addons a
            ORDER BY a.updated_at DESC
            LIMIT 10
        `);


        res.json({
            success: true,
            data: {
                ...totals.rows[0],
                ...assignments.rows[0],
                revenue_by_addon: revenue.rows,
                lifecycle_spread: lifecycle.rows,
                recent_activity: activity.rows
            }
        });

    } catch (error) {

        console.error("Custom Add-on Dashboard Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load custom add-on dashboard",
            error: error.message
        });
    }
};


// ============================================================
// DROPDOWNS
// ============================================================

exports.getDropdowns = async (req, res) => {
    try {

        const addons = await pool.query(`
            SELECT
                id,
                addon_name,
                addon_code,
                status
            FROM custom_addons
            WHERE status IN (
                'Active',
                'Approved',
                'Installed'
            )
            ORDER BY addon_name
        `);


        res.json({
            success: true,

            addons: addons.rows,

            plans: PLAN_NAMES,

            statuses: ADDON_STATUSES,

            assignmentStatuses: ASSIGNMENT_STATUSES,

            requestStatuses: REQUEST_STATUSES,

            activationStatuses: ACTIVATION_STATUSES
        });

    } catch (error) {

        console.error("Custom Add-on Dropdown Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load custom add-on dropdowns",
            error: error.message
        });
    }
};


// ============================================================
// ADD-ONS LIST
// ============================================================

exports.getAddons = async (req, res) => {
    try {

        const {
            search = "",
            category = "",
            status = "",
            billing_type = "",
            plan = "",
            start_date = "",
            end_date = ""
        } = req.query;


        const conditions = [];
        const values = [];


        if (search.trim()) {

            values.push(`%${search.trim()}%`);

            conditions.push(`
                (
                    a.addon_name ILIKE $${values.length}
                    OR
                    a.addon_code ILIKE $${values.length}
                )
            `);
        }


        if (category) {

            values.push(category);

            conditions.push(
                `a.category = $${values.length}`
            );
        }


        if (status) {

            values.push(status);

            conditions.push(
                `a.status = $${values.length}`
            );
        }


        if (billing_type) {

            values.push(billing_type);

            conditions.push(
                `a.billing_type = $${values.length}`
            );
        }


        if (start_date) {

            values.push(start_date);

            conditions.push(
                `a.start_date >= $${values.length}`
            );
        }


        if (end_date) {

            values.push(end_date);

            conditions.push(
                `a.start_date <= $${values.length}`
            );
        }


        const whereClause =
            conditions.length
                ? `WHERE ${conditions.join(" AND ")}`
                : "";


        const result = await pool.query(`
            SELECT
                a.id,
                a.addon_name,
                a.addon_code,
                a.description,
                a.category,
                a.version,
                a.price,
                a.billing_type,
                a.validity_days,
                a.status,
                a.start_date,
                a.expiry_date,

                COALESCE(
                    STRING_AGG(
                        DISTINCT pm.plan_name,
                        ', '
                        ORDER BY pm.plan_name
                    ),
                    ''
                ) AS assigned_plans,

                COUNT(
                    DISTINCT caa.id
                )::int AS customers

            FROM custom_addons a

            LEFT JOIN custom_addon_plan_mappings pm
                ON pm.addon_id = a.id
                AND pm.available = TRUE

            LEFT JOIN custom_addon_assignments caa
                ON caa.addon_id = a.id

            ${whereClause}

            GROUP BY
                a.id

            ORDER BY a.id DESC
        `, values);


        let rows = result.rows;


        if (plan) {

            rows = rows.filter(row => {

                const plans =
                    String(
                        row.assigned_plans || ""
                    )
                    .split(",")
                    .map(x => x.trim());

                return plans.includes(plan);
            });
        }


        res.json({
            success: true,
            count: rows.length,
            data: rows
        });

    } catch (error) {

        console.error("Get Custom Add-ons Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to get add-ons",
            error: error.message
        });
    }
};


// ============================================================
// GET SINGLE ADD-ON
// ============================================================

exports.getAddonById = async (req, res) => {
    try {

        const { id } = req.params;


        const addonResult = await pool.query(`
            SELECT *
            FROM custom_addons
            WHERE id = $1
        `, [id]);


        if (!addonResult.rows.length) {

            return res.status(404).json({
                success: false,
                message: "Add-on not found"
            });
        }


        const features = await pool.query(`
            SELECT
                id,
                feature_data
            FROM custom_addon_features
            WHERE addon_id = $1
            ORDER BY id
        `, [id]);


        const mappings = await pool.query(`
            SELECT
                id,
                plan_name,
                available,
                price
            FROM custom_addon_plan_mappings
            WHERE addon_id = $1
            ORDER BY
                CASE plan_name
                    WHEN 'Free' THEN 1
                    WHEN 'Standard' THEN 2
                    WHEN 'Premium' THEN 3
                    WHEN 'Enterprise' THEN 4
                    WHEN 'Custom' THEN 5
                END
        `, [id]);


        res.json({
            success: true,

            data: {
                ...addonResult.rows[0],

                features: features.rows,

                plan_mapping: mappings.rows
            }
        });

    } catch (error) {

        console.error("Get Custom Add-on Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to get add-on",
            error: error.message
        });
    }
};


// ============================================================
// CREATE ADD-ON
// ============================================================

exports.createAddon = async (req, res) => {
    const client = await pool.connect();

    try {

        const {
            addon_name,
            addon_code,
            description,
            category,
            version,
            price,
            billing_type,
            validity_days,
            status,
            start_date,
            expiry_date,
            features,
            plan_mapping,
            plugin_identifier,
            module_key,
            plugin_version,
            activation_status,
            configuration_json
        } = req.body;


        if (
            !addon_name ||
            !addon_code ||
            !category ||
            !version ||
            price === undefined ||
            !billing_type ||
            validity_days === undefined ||
            !status
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "Required add-on fields are missing"
            });
        }


        if (!ADDON_STATUSES.includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid add-on status"
            });
        }


        await client.query("BEGIN");


        const addonResult = await client.query(`
            INSERT INTO custom_addons
            (
                addon_name,
                addon_code,
                description,
                category,
                version,
                price,
                billing_type,
                validity_days,
                status,
                start_date,
                expiry_date,
                plugin_identifier,
                module_key,
                plugin_version,
                activation_status,
                configuration_json
            )
            VALUES
            (
                $1,$2,$3,$4,$5,$6,$7,$8,$9,
                $10,$11,$12,$13,$14,$15,$16
            )
            RETURNING *
        `, [
            addon_name,
            addon_code,
            description || null,
            category,
            version,
            Number(price),
            billing_type,
            Number(validity_days),
            status,
            start_date || null,
            expiry_date || null,
            plugin_identifier || null,
            module_key || null,
            plugin_version || null,
            activation_status || "Not Installed",
            configuration_json || {}
        ]);


        const addon = addonResult.rows[0];


        if (Array.isArray(features)) {

            for (const feature of features) {

                await client.query(`
                    INSERT INTO custom_addon_features
                    (
                        addon_id,
                        feature_data
                    )
                    VALUES ($1,$2)
                `, [
                    addon.id,
                    feature || {}
                ]);
            }
        }


        if (Array.isArray(plan_mapping)) {

            for (const mapping of plan_mapping) {

                if (!PLAN_NAMES.includes(mapping.plan_name)) {
                    continue;
                }

                await client.query(`
                    INSERT INTO custom_addon_plan_mappings
                    (
                        addon_id,
                        plan_name,
                        available,
                        price
                    )
                    VALUES ($1,$2,$3,$4)
                `, [
                    addon.id,
                    mapping.plan_name,
                    Boolean(mapping.available),
                    Number(mapping.price || 0)
                ]);
            }
        }


        await client.query("COMMIT");


        res.status(201).json({
            success: true,
            message: "Add-on created successfully",
            data: addon
        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error("Create Custom Add-on Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create add-on",
            error: error.message
        });

    } finally {

        client.release();
    }
};


// ============================================================
// UPDATE ADD-ON
// ============================================================

exports.updateAddon = async (req, res) => {
    const client = await pool.connect();

    try {

        const { id } = req.params;

        const {
            addon_name,
            addon_code,
            description,
            category,
            version,
            price,
            billing_type,
            validity_days,
            status,
            start_date,
            expiry_date,
            features,
            plan_mapping,
            plugin_identifier,
            module_key,
            plugin_version,
            activation_status,
            configuration_json
        } = req.body;


        await client.query("BEGIN");


        const result = await client.query(`
            UPDATE custom_addons
            SET
                addon_name = $1,
                addon_code = $2,
                description = $3,
                category = $4,
                version = $5,
                price = $6,
                billing_type = $7,
                validity_days = $8,
                status = $9,
                start_date = $10,
                expiry_date = $11,
                plugin_identifier = $12,
                module_key = $13,
                plugin_version = $14,
                activation_status = $15,
                configuration_json = $16,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $17
            RETURNING *
        `, [
            addon_name,
            addon_code,
            description || null,
            category,
            version,
            Number(price),
            billing_type,
            Number(validity_days),
            status,
            start_date || null,
            expiry_date || null,
            plugin_identifier || null,
            module_key || null,
            plugin_version || null,
            activation_status || "Not Installed",
            configuration_json || {},
            id
        ]);


        if (!result.rows.length) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Add-on not found"
            });
        }


        await client.query(`
            DELETE FROM custom_addon_features
            WHERE addon_id = $1
        `, [id]);


        if (Array.isArray(features)) {

            for (const feature of features) {

                await client.query(`
                    INSERT INTO custom_addon_features
                    (
                        addon_id,
                        feature_data
                    )
                    VALUES ($1,$2)
                `, [
                    id,
                    feature || {}
                ]);
            }
        }


        await client.query(`
            DELETE FROM custom_addon_plan_mappings
            WHERE addon_id = $1
        `, [id]);


        if (Array.isArray(plan_mapping)) {

            for (const mapping of plan_mapping) {

                if (!PLAN_NAMES.includes(mapping.plan_name)) {
                    continue;
                }

                await client.query(`
                    INSERT INTO custom_addon_plan_mappings
                    (
                        addon_id,
                        plan_name,
                        available,
                        price
                    )
                    VALUES ($1,$2,$3,$4)
                `, [
                    id,
                    mapping.plan_name,
                    Boolean(mapping.available),
                    Number(mapping.price || 0)
                ]);
            }
        }


        await client.query("COMMIT");


        res.json({
            success: true,
            message: "Add-on updated successfully",
            data: result.rows[0]
        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error("Update Custom Add-on Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update add-on",
            error: error.message
        });

    } finally {

        client.release();
    }
};


// ============================================================
// DUPLICATE ADD-ON
// ============================================================

exports.duplicateAddon = async (req, res) => {
    const client = await pool.connect();

    try {

        const { id } = req.params;

        await client.query("BEGIN");


        const addonResult = await client.query(`
            SELECT *
            FROM custom_addons
            WHERE id = $1
        `, [id]);


        if (!addonResult.rows.length) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Add-on not found"
            });
        }


        const addon = addonResult.rows[0];


        const code =
            `${addon.addon_code}-COPY-${Date.now()}`;


        const inserted = await client.query(`
            INSERT INTO custom_addons
            (
                addon_name,
                addon_code,
                description,
                category,
                version,
                price,
                billing_type,
                validity_days,
                status,
                start_date,
                expiry_date,
                plugin_identifier,
                module_key,
                plugin_version,
                activation_status,
                configuration_json
            )
            VALUES
            (
                $1,$2,$3,$4,$5,$6,$7,$8,
                'Draft',$9,$10,$11,$12,$13,
                'Not Installed',$14
            )
            RETURNING *
        `, [
            `${addon.addon_name} Copy`,
            code,
            addon.description,
            addon.category,
            addon.version,
            addon.price,
            addon.billing_type,
            addon.validity_days,
            addon.start_date,
            addon.expiry_date,
            addon.plugin_identifier,
            addon.module_key,
            addon.plugin_version,
            addon.configuration_json
        ]);


        const newAddon = inserted.rows[0];


        const features = await client.query(`
            SELECT feature_data
            FROM custom_addon_features
            WHERE addon_id = $1
        `, [id]);


        for (const feature of features.rows) {

            await client.query(`
                INSERT INTO custom_addon_features
                (
                    addon_id,
                    feature_data
                )
                VALUES ($1,$2)
            `, [
                newAddon.id,
                feature.feature_data
            ]);
        }


        const mappings = await client.query(`
            SELECT
                plan_name,
                available,
                price
            FROM custom_addon_plan_mappings
            WHERE addon_id = $1
        `, [id]);


        for (const mapping of mappings.rows) {

            await client.query(`
                INSERT INTO custom_addon_plan_mappings
                (
                    addon_id,
                    plan_name,
                    available,
                    price
                )
                VALUES ($1,$2,$3,$4)
            `, [
                newAddon.id,
                mapping.plan_name,
                mapping.available,
                mapping.price
            ]);
        }


        await client.query("COMMIT");


        res.status(201).json({
            success: true,
            message: "Add-on duplicated successfully",
            data: newAddon
        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error("Duplicate Custom Add-on Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to duplicate add-on",
            error: error.message
        });

    } finally {

        client.release();
    }
};


// ============================================================
// ACTIVATE / DEACTIVATE
// ============================================================

exports.toggleAddon = async (req, res) => {
    try {

        const { id } = req.params;


        const result = await pool.query(`
            UPDATE custom_addons
            SET
                status =
                    CASE
                        WHEN status = 'Active'
                        THEN 'Inactive'
                        ELSE 'Active'
                    END,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `, [id]);


        if (!result.rows.length) {

            return res.status(404).json({
                success: false,
                message: "Add-on not found"
            });
        }


        res.json({
            success: true,
            message: "Add-on status updated",
            data: result.rows[0]
        });

    } catch (error) {

        console.error("Toggle Custom Add-on Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update add-on status",
            error: error.message
        });
    }
};


// ============================================================
// DELETE ADD-ON
// ============================================================

exports.deleteAddon = async (req, res) => {
    try {

        const { id } = req.params;


        const result = await pool.query(`
            DELETE FROM custom_addons
            WHERE id = $1
            RETURNING id
        `, [id]);


        if (!result.rows.length) {

            return res.status(404).json({
                success: false,
                message: "Add-on not found"
            });
        }


        res.json({
            success: true,
            message: "Add-on deleted successfully"
        });

    } catch (error) {

        console.error("Delete Custom Add-on Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete add-on",
            error: error.message
        });
    }
};


// ============================================================
// ASSIGNMENTS
// ============================================================

exports.getAssignments = async (req, res) => {
    try {

        const {
            search = ""
        } = req.query;


        const values = [];
        let whereClause = "";


        if (search.trim()) {

            values.push(`%${search.trim()}%`);

            whereClause = `
                WHERE
                    a.addon_name ILIKE $1
                    OR a.addon_code ILIKE $1
                    OR caa.assigned_to ILIKE $1
                    OR caa.party_type ILIKE $1
            `;
        }


        const result = await pool.query(`
            SELECT
                caa.id,

                a.addon_name,
                a.addon_code,

                caa.assigned_to,
                caa.party_type,

                caa.assigned_date,
                caa.activation_date,
                caa.expiry_date,

                caa.status

            FROM custom_addon_assignments caa

            INNER JOIN custom_addons a
                ON a.id = caa.addon_id

            ${whereClause}

            ORDER BY caa.id DESC
        `, values);


        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {

        console.error("Get Assignments Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to get assignments",
            error: error.message
        });
    }
};


// ============================================================
// CREATE ASSIGNMENT
// ============================================================

exports.createAssignment = async (req, res) => {
    try {

        const {
            addon_id,
            assigned_to,
            party_type,
            assigned_date,
            activation_date,
            expiry_date
        } = req.body;


        if (
            !addon_id ||
            !assigned_to ||
            !party_type ||
            !assigned_date ||
            !activation_date ||
            !expiry_date
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "All assignment fields are required"
            });
        }


        const addon = await pool.query(`
            SELECT
                id,
                status
            FROM custom_addons
            WHERE id = $1
        `, [addon_id]);


        if (!addon.rows.length) {

            return res.status(404).json({
                success: false,
                message: "Add-on not found"
            });
        }


        if (
            ![
                "Active",
                "Approved",
                "Installed"
            ].includes(addon.rows[0].status)
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "Only active, approved or installed add-ons can be assigned"
            });
        }


        const result = await pool.query(`
            INSERT INTO custom_addon_assignments
            (
                addon_id,
                assigned_to,
                party_type,
                assigned_date,
                activation_date,
                expiry_date,
                status
            )
            VALUES
            (
                $1,$2,$3,$4,$5,$6,'Active'
            )
            RETURNING *
        `, [
            addon_id,
            assigned_to,
            party_type,
            assigned_date,
            activation_date,
            expiry_date
        ]);


        res.status(201).json({
            success: true,
            message: "Add-on assigned successfully",
            data: result.rows[0]
        });

    } catch (error) {

        console.error("Create Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to assign add-on",
            error: error.message
        });
    }
};


// ============================================================
// DISABLE ASSIGNMENT
// ============================================================

exports.disableAssignment = async (req, res) => {
    try {

        const { id } = req.params;


        const result = await pool.query(`
            UPDATE custom_addon_assignments
            SET
                status =
                    CASE
                        WHEN status = 'Active'
                        THEN 'Inactive'
                        ELSE 'Active'
                    END,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `, [id]);


        if (!result.rows.length) {

            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }


        res.json({
            success: true,
            message: "Assignment status updated",
            data: result.rows[0]
        });

    } catch (error) {

        console.error("Disable Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update assignment",
            error: error.message
        });
    }
};


// ============================================================
// DELETE ASSIGNMENT
// ============================================================

exports.deleteAssignment = async (req, res) => {
    try {

        const { id } = req.params;


        const result = await pool.query(`
            DELETE FROM custom_addon_assignments
            WHERE id = $1
            RETURNING id
        `, [id]);


        if (!result.rows.length) {

            return res.status(404).json({
                success: false,
                message: "Assignment not found"
            });
        }


        res.json({
            success: true,
            message: "Assignment deleted successfully"
        });

    } catch (error) {

        console.error("Delete Assignment Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete assignment",
            error: error.message
        });
    }
};


// ============================================================
// REQUESTS
// ============================================================

exports.getRequests = async (req, res) => {
    try {

        const {
            search = ""
        } = req.query;


        const values = [];
        let whereClause = "";


        if (search.trim()) {

            values.push(`%${search.trim()}%`);

            whereClause = `
                WHERE
                    r.request_id ILIKE $1
                    OR r.requested_by ILIKE $1
                    OR r.party_name ILIKE $1
                    OR a.addon_name ILIKE $1
                    OR a.addon_code ILIKE $1
            `;
        }


        const result = await pool.query(`
            SELECT
                r.id,
                r.request_id,
                r.requested_by,

                r.party_name,
                r.party_type,

                a.addon_name,
                a.addon_code,

                r.description,
                r.requested_date,
                r.status

            FROM custom_addon_requests r

            INNER JOIN custom_addons a
                ON a.id = r.addon_id

            ${whereClause}

            ORDER BY r.id DESC
        `, values);


        res.json({
            success: true,
            count: result.rows.length,
            data: result.rows
        });

    } catch (error) {

        console.error("Get Requests Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to get requests",
            error: error.message
        });
    }
};


// ============================================================
// CREATE REQUEST
// ============================================================

exports.createRequest = async (req, res) => {
    try {

        const {
            requested_by,
            party_name,
            party_type,
            addon_id,
            description,
            requested_date
        } = req.body;


        if (
            !requested_by ||
            !party_name ||
            !party_type ||
            !addon_id ||
            !requested_date
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "Required request fields are missing"
            });
        }


        const requestIdResult = await pool.query(`
            SELECT
                COUNT(*)::int + 1 AS next_number
            FROM custom_addon_requests
        `);


        const nextNumber =
            requestIdResult.rows[0].next_number;


        const year =
            new Date().getFullYear();


        const requestId =
            `REQ-${year}-${String(nextNumber).padStart(4, "0")}`;


        const result = await pool.query(`
            INSERT INTO custom_addon_requests
            (
                request_id,
                requested_by,
                party_name,
                party_type,
                addon_id,
                description,
                requested_date,
                status
            )
            VALUES
            (
                $1,$2,$3,$4,$5,$6,$7,'Pending'
            )
            RETURNING *
        `, [
            requestId,
            requested_by,
            party_name,
            party_type,
            addon_id,
            description || null,
            requested_date
        ]);


        res.status(201).json({
            success: true,
            message: "Add-on request created successfully",
            data: result.rows[0]
        });

    } catch (error) {

        console.error("Create Request Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create request",
            error: error.message
        });
    }
};


// ============================================================
// UPDATE REQUEST STATUS
// ============================================================

exports.updateRequestStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;


        if (!REQUEST_STATUSES.includes(status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid request status"
            });
        }


        const result = await pool.query(`
            UPDATE custom_addon_requests
            SET
                status = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING *
        `, [
            status,
            id
        ]);


        if (!result.rows.length) {

            return res.status(404).json({
                success: false,
                message: "Request not found"
            });
        }


        res.json({
            success: true,
            message: "Request status updated successfully",
            data: result.rows[0]
        });

    } catch (error) {

        console.error("Update Request Status Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update request status",
            error: error.message
        });
    }
};


// ============================================================
// EXPORT ADD-ONS
// ============================================================

exports.exportAddons = async (req, res) => {
    try {

        const result = await pool.query(`
            SELECT
                a.addon_name,
                a.addon_code,
                a.category,
                a.version,
                a.price,
                a.billing_type,
                a.status,
                a.start_date,
                a.expiry_date
            FROM custom_addons a
            ORDER BY a.id DESC
        `);


        const header = [
            "Add-on",
            "Code",
            "Category",
            "Version",
            "Price",
            "Billing",
            "Status",
            "Start date",
            "Expiry date"
        ];


        const lines = [
            header.join(",")
        ];


        for (const row of result.rows) {

            lines.push([
                row.addon_name,
                row.addon_code,
                row.category,
                row.version,
                row.price,
                row.billing_type,
                row.status,
                row.start_date || "",
                row.expiry_date || ""
            ]
                .map(value =>
                    `"${String(value).replace(/"/g, '""')}"`
                )
                .join(",")
            );
        }


        res.setHeader(
            "Content-Type",
            "text/csv"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="custom-addons.csv"'
        );


        res.send(lines.join("\n"));

    } catch (error) {

        console.error("Export Add-ons Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to export add-ons",
            error: error.message
        });
    }
};


// ============================================================
// EXPORT ASSIGNMENTS
// ============================================================

exports.exportAssignments = async (req, res) => {
    try {

        const result = await pool.query(`
            SELECT
                a.addon_name,
                a.addon_code,
                caa.assigned_to,
                caa.party_type,
                caa.assigned_date,
                caa.activation_date,
                caa.expiry_date,
                caa.status
            FROM custom_addon_assignments caa
            INNER JOIN custom_addons a
                ON a.id = caa.addon_id
            ORDER BY caa.id DESC
        `);


        const header = [
            "Add-on",
            "Code",
            "Assigned to",
            "Type",
            "Assigned date",
            "Activation date",
            "Expiry date",
            "Status"
        ];


        const lines = [
            header.join(",")
        ];


        for (const row of result.rows) {

            lines.push([
                row.addon_name,
                row.addon_code,
                row.assigned_to,
                row.party_type,
                row.assigned_date,
                row.activation_date,
                row.expiry_date,
                row.status
            ]
                .map(value =>
                    `"${String(value).replace(/"/g, '""')}"`
                )
                .join(",")
            );
        }


        res.setHeader(
            "Content-Type",
            "text/csv"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="custom-addon-assignments.csv"'
        );


        res.send(lines.join("\n"));

    } catch (error) {

        console.error("Export Assignments Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to export assignments",
            error: error.message
        });
    }
};


// ============================================================
// EXPORT REQUESTS
// ============================================================

exports.exportRequests = async (req, res) => {
    try {

        const result = await pool.query(`
            SELECT
                r.request_id,
                r.requested_by,
                r.party_name,
                r.party_type,
                a.addon_name,
                a.addon_code,
                r.description,
                r.requested_date,
                r.status
            FROM custom_addon_requests r
            INNER JOIN custom_addons a
                ON a.id = r.addon_id
            ORDER BY r.id DESC
        `);


        const header = [
            "Request ID",
            "Requested by",
            "Customer / Dealer",
            "Type",
            "Add-on",
            "Description",
            "Requested",
            "Status"
        ];


        const lines = [
            header.join(",")
        ];


        for (const row of result.rows) {

            lines.push([
                row.request_id,
                row.requested_by,
                row.party_name,
                row.party_type,
                row.addon_name,
                row.description || "",
                row.requested_date,
                row.status
            ]
                .map(value =>
                    `"${String(value).replace(/"/g, '""')}"`
                )
                .join(",")
            );
        }


        res.setHeader(
            "Content-Type",
            "text/csv"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="custom-addon-requests.csv"'
        );


        res.send(lines.join("\n"));

    } catch (error) {

        console.error("Export Requests Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to export requests",
            error: error.message
        });
    }
};