const pool = require("../config/db");
const fs = require("fs");
const path = require("path");

const SOFTWARE_STORAGE_PATH = path.join(
    process.cwd(),
    "storage",
    "software"
);

// =====================================================
// GET SOFTWARE DOWNLOADS
// GET /api/software
// =====================================================
exports.getSoftwareDownloads = async (req, res) => {
    try {
        const {
            search = "",
            type = "All types",
            access = "All access"
        } = req.query;

        const conditions = [];
        const values = [];

        // ---------------------------------------------
        // SEARCH
        // ---------------------------------------------
        if (search.trim() !== "") {
            values.push(`%${search.trim()}%`);

            conditions.push(`
                (
                    software ILIKE $${values.length}
                    OR platform ILIKE $${values.length}
                )
            `);
        }

        // ---------------------------------------------
        // TYPE FILTER
        // ---------------------------------------------
        if (
            type &&
            type !== "All types"
        ) {
            values.push(type);

            conditions.push(`
                type = $${values.length}
            `);
        }

        // ---------------------------------------------
        // ACCESS FILTER
        // ---------------------------------------------
        if (
            access &&
            access !== "All access"
        ) {
            values.push(access);

            conditions.push(`
                access = $${values.length}
            `);
        }

        const whereClause =
            conditions.length > 0
                ? `WHERE ${conditions.join(" AND ")}`
                : "";

        // ---------------------------------------------
        // SOFTWARE LIST
        // ---------------------------------------------
        const listQuery = `
            SELECT
                id,
                software,
                platform,
                description,
                version,
                type,
                requires,
                updated_date,
                size_mb,
                access,
                ready_to_download
            FROM software_packages
            ${whereClause}
            ORDER BY updated_date DESC, id ASC
        `;

        const listResult = await pool.query(
            listQuery,
            values
        );

        // ---------------------------------------------
        // SUMMARY
        // ---------------------------------------------
        const summaryResult = await pool.query(`
            SELECT
                COUNT(*) FILTER (
                    WHERE access = 'Authorized'
                ) AS authorized_packages,

                COUNT(*) FILTER (
                    WHERE access = 'Authorized'
                    AND ready_to_download = TRUE
                ) AS ready_to_download,

                COUNT(*) FILTER (
                    WHERE access = 'Not in your plan'
                ) AS not_in_your_plan

            FROM software_packages
        `);

        const summary = summaryResult.rows[0];

        // ---------------------------------------------
        // DOWNLOADED SESSION
        // ---------------------------------------------
        const downloadedSession =
            Number(req.session?.softwareDownloads || 0);

        res.json({
            summary: {
                authorizedPackages:
                    Number(summary.authorized_packages),

                readyToDownload:
                    Number(summary.ready_to_download),

                downloadedSession,

                notInYourPlan:
                    Number(summary.not_in_your_plan)
            },

            filters: {
                search,
                type,
                access
            },

            software: listResult.rows.map((item) => ({
                id: item.id,

                software: item.software,

                platform: item.platform,

                description: item.description,

                version: item.version,

                type: item.type,

                requires: item.requires,

                updated: item.updated_date,

                size: `${item.size_mb} MB`,

                access: item.access,

                readyToDownload:
                    item.ready_to_download
            }))
        });

    } catch (error) {
        console.error(
            "Get software downloads error:",
            error
        );

        res.status(500).json({
            message: "Failed to load software downloads."
        });
    }
};


// =====================================================
// GET SINGLE SOFTWARE
// GET /api/software/:id
// =====================================================
exports.getSoftwareById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `
            SELECT
                id,
                software,
                platform,
                description,
                version,
                type,
                requires,
                updated_date,
                size_mb,
                access,
                ready_to_download
            FROM software_packages
            WHERE id = $1
            `,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Software package not found."
            });
        }

        const item = result.rows[0];

        res.json({
            id: item.id,
            software: item.software,
            platform: item.platform,
            description: item.description,
            version: item.version,
            type: item.type,
            requires: item.requires,
            updated: item.updated_date,
            size: `${item.size_mb} MB`,
            access: item.access,
            readyToDownload:
                item.ready_to_download
        });

    } catch (error) {
        console.error(
            "Get software by id error:",
            error
        );

        res.status(500).json({
            message: "Failed to load software package."
        });
    }
};


// =====================================================
// DOWNLOAD SOFTWARE
// GET /api/software/:id/download
// =====================================================
exports.downloadSoftware = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `
            SELECT
                id,
                software,
                version,
                access,
                ready_to_download,
                file_name
            FROM software_packages
            WHERE id = $1
            `,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Software package not found."
            });
        }

        const software = result.rows[0];

        // ---------------------------------------------
        // ACCESS CHECK
        // ---------------------------------------------
        if (software.access !== "Authorized") {
            return res.status(403).json({
                message:
                    "This software package is not available for your plan."
            });
        }

        // ---------------------------------------------
        // READY CHECK
        // ---------------------------------------------
        if (!software.ready_to_download) {
            return res.status(403).json({
                message:
                    "This software package is not ready for download."
            });
        }

        // ---------------------------------------------
        // FILE CHECK
        // ---------------------------------------------
        if (!software.file_name) {
            return res.status(404).json({
                message:
                    "Software file is not available."
            });
        }

        const filePath = path.join(
            SOFTWARE_STORAGE_PATH,
            software.file_name
        );

        // Prevent missing file response
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message:
                    "Software file is not available on the server."
            });
        }

        // ---------------------------------------------
        // SESSION DOWNLOAD COUNT
        // ---------------------------------------------
        if (req.session) {
            req.session.softwareDownloads =
                Number(
                    req.session.softwareDownloads || 0
                ) + 1;
        }

        // ---------------------------------------------
        // REAL FILE DOWNLOAD
        // ---------------------------------------------
        return res.download(
            filePath,
            software.file_name,
            (error) => {
                if (error) {
                    console.error(
                        "Software download error:",
                        error
                    );
                }
            }
        );

    } catch (error) {
        console.error(
            "Download software error:",
            error
        );

        if (!res.headersSent) {
            res.status(500).json({
                message:
                    "Failed to download software."
            });
        }
    }
};