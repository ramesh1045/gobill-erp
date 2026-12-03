const pool = require("../config/db");


// ======================================================
// GET BRANCHES
// ======================================================

const getBranches = async (req, res) => {

    try {

        const {
            search = "",
            status = "All"
        } = req.query;

        let query = `
            SELECT
                id,
                branch_name,
                branch_code,
                status,
                mobile,
                email,
                gst_number,
                warehouse,
                branch_manager,
                address,
                created_at,
                updated_at
            FROM branches
            WHERE 1 = 1
        `;

        const values = [];

        // Search branches
        if (search.trim()) {

            values.push(`%${search.trim()}%`);

            query += `
                AND (
                    branch_name ILIKE $${values.length}
                    OR branch_code ILIKE $${values.length}
                    OR branch_manager ILIKE $${values.length}
                    OR warehouse ILIKE $${values.length}
                    OR mobile ILIKE $${values.length}
                    OR email ILIKE $${values.length}
                    OR gst_number ILIKE $${values.length}
                )
            `;
        }

        // Status filter
        if (
            status === "Active" ||
            status === "Inactive"
        ) {

            values.push(status);

            query += `
                AND status = $${values.length}
            `;
        }

        query += `
            ORDER BY id DESC
        `;

        const result = await pool.query(
            query,
            values
        );

        return res.json({
            success: true,
            count: result.rows.length,
            branches: result.rows
        });

    } catch (error) {

        console.error(
            "Get branches error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


// ======================================================
// GET SINGLE BRANCH
// ======================================================

const getBranchById = async (req, res) => {

    try {

        const { id } = req.params;

        const result = await pool.query(
            `
            SELECT
                id,
                branch_name,
                branch_code,
                status,
                mobile,
                email,
                gst_number,
                warehouse,
                branch_manager,
                address,
                created_at,
                updated_at
            FROM branches
            WHERE id = $1
            `,
            [id]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Branch not found"
            });
        }

        return res.json({
            success: true,
            branch: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Get branch error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


// ======================================================
// CREATE BRANCH
// ======================================================

const createBranch = async (req, res) => {

    try {

        const {
            branch_name,
            branch_code,
            status,
            mobile,
            email,
            gst_number,
            warehouse,
            branch_manager,
            address
        } = req.body;


        // Branch Name required
        if (!branch_name || !branch_name.trim()) {

            return res.status(400).json({
                success: false,
                message: "Branch Name is required"
            });
        }


        // Status required
        if (!status) {

            return res.status(400).json({
                success: false,
                message: "Status is required"
            });
        }


        // Status validation
        if (
            status !== "Active" &&
            status !== "Inactive"
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "Status must be Active or Inactive"
            });
        }


        const result = await pool.query(
            `
            INSERT INTO branches (
                branch_name,
                branch_code,
                status,
                mobile,
                email,
                gst_number,
                warehouse,
                branch_manager,
                address
            )
            VALUES (
                $1,
                $2,
                $3,
                $4,
                $5,
                $6,
                $7,
                $8,
                $9
            )
            RETURNING
                id,
                branch_name,
                branch_code,
                status,
                mobile,
                email,
                gst_number,
                warehouse,
                branch_manager,
                address,
                created_at,
                updated_at
            `,
            [
                branch_name.trim(),
                branch_code || null,
                status,
                mobile || null,
                email || null,
                gst_number || null,
                warehouse || null,
                branch_manager || null,
                address || null
            ]
        );


        return res.status(201).json({
            success: true,
            message: "Branch created successfully",
            branch: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Create branch error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


// ======================================================
// UPDATE BRANCH
// ======================================================

const updateBranch = async (req, res) => {

    try {

        const { id } = req.params;

        const {
            branch_name,
            branch_code,
            status,
            mobile,
            email,
            gst_number,
            warehouse,
            branch_manager,
            address
        } = req.body;


        if (!branch_name || !branch_name.trim()) {

            return res.status(400).json({
                success: false,
                message: "Branch Name is required"
            });
        }


        if (!status) {

            return res.status(400).json({
                success: false,
                message: "Status is required"
            });
        }


        if (
            status !== "Active" &&
            status !== "Inactive"
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "Status must be Active or Inactive"
            });
        }


        const result = await pool.query(
            `
            UPDATE branches
            SET
                branch_name = $1,
                branch_code = $2,
                status = $3,
                mobile = $4,
                email = $5,
                gst_number = $6,
                warehouse = $7,
                branch_manager = $8,
                address = $9,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $10
            RETURNING
                id,
                branch_name,
                branch_code,
                status,
                mobile,
                email,
                gst_number,
                warehouse,
                branch_manager,
                address,
                created_at,
                updated_at
            `,
            [
                branch_name.trim(),
                branch_code || null,
                status,
                mobile || null,
                email || null,
                gst_number || null,
                warehouse || null,
                branch_manager || null,
                address || null,
                id
            ]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Branch not found"
            });
        }


        return res.json({
            success: true,
            message: "Branch updated successfully",
            branch: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Update branch error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


// ======================================================
// DELETE BRANCH
// ======================================================

const deleteBranch = async (req, res) => {

    try {

        const { id } = req.params;

        const result = await pool.query(
            `
            DELETE FROM branches
            WHERE id = $1
            RETURNING id
            `,
            [id]
        );


        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Branch not found"
            });
        }


        return res.json({
            success: true,
            message: "Branch deleted successfully"
        });

    } catch (error) {

        console.error(
            "Delete branch error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


module.exports = {
    getBranches,
    getBranchById,
    createBranch,
    updateBranch,
    deleteBranch
};