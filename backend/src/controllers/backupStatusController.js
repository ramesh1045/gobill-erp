const pool = require("../config/db");
const PDFDocument = require("pdfkit");


// GET BACKUP STATUS
exports.getBackupStatus = async (req, res) => {
    try {

        const statusResult = await pool.query(`
            SELECT
                id,
                backup_health,
                last_backup,
                restore_points,
                next_backup,
                destination,
                schedule,
                retention
            FROM backup_status
            ORDER BY id DESC
            LIMIT 1
        `);

        const recentResult = await pool.query(`
            SELECT
                id,
                backup_date,
                size,
                result
            FROM backup_recent
            ORDER BY backup_date DESC
        `);

        if (statusResult.rows.length === 0) {
            return res.status(404).json({
                message: "Backup status not found."
            });
        }

        const status = statusResult.rows[0];

        res.status(200).json({
            backupHealth: status.backup_health,
            lastBackup: status.last_backup,
            restorePoints: status.restore_points,
            nextBackup: status.next_backup,

            configuration: {
                destination: status.destination,
                schedule: status.schedule,
                retention: status.retention,
                nextBackup: status.next_backup
            },

            recentBackups: recentResult.rows
        });

    } catch (error) {

        console.error(
            "Get backup status error:",
            error
        );

        res.status(500).json({
            message: "Failed to fetch backup status."
        });
    }
};



// EXPORT CSV
exports.exportCSV = async (req, res) => {
    try {

        const statusResult = await pool.query(`
            SELECT
                backup_health,
                last_backup,
                restore_points,
                next_backup,
                destination,
                schedule,
                retention
            FROM backup_status
            ORDER BY id DESC
            LIMIT 1
        `);

        const recentResult = await pool.query(`
            SELECT
                backup_date,
                size,
                result
            FROM backup_recent
            ORDER BY backup_date DESC
        `);

        if (statusResult.rows.length === 0) {
            return res.status(404).json({
                message: "Backup status not found."
            });
        }

        const status = statusResult.rows[0];

        const escapeCSV = (value) => {
            if (value === null || value === undefined) {
                return "";
            }

            return `"${String(value).replace(/"/g, '""')}"`;
        };


        let csv = "";

        csv += "Backup Health,Last Backup,Restore Points,Next Backup,Destination,Schedule,Retention\n";

        csv += [
            escapeCSV(status.backup_health),
            escapeCSV(status.last_backup),
            escapeCSV(status.restore_points),
            escapeCSV(status.next_backup),
            escapeCSV(status.destination),
            escapeCSV(status.schedule),
            escapeCSV(status.retention)
        ].join(",");

        csv += "\n\n";

        csv += "Date,Size,Result\n";

        recentResult.rows.forEach((row) => {

            csv += [
                escapeCSV(row.backup_date),
                escapeCSV(row.size),
                escapeCSV(row.result)
            ].join(",");

            csv += "\n";
        });


        res.setHeader(
            "Content-Type",
            "text/csv; charset=utf-8"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="backup-status.csv"'
        );

        res.status(200).send(csv);

    } catch (error) {

        console.error(
            "Export CSV error:",
            error
        );

        res.status(500).json({
            message: "Failed to export CSV."
        });
    }
};



const XLSX = require("xlsx");

exports.exportExcel = async (req, res) => {
    try {

        const statusResult = await pool.query(`
            SELECT
                backup_health,
                last_backup,
                restore_points,
                next_backup,
                destination,
                schedule,
                retention
            FROM backup_status
            ORDER BY id DESC
            LIMIT 1
        `);

        const recentResult = await pool.query(`
            SELECT
                backup_date,
                size,
                result
            FROM backup_recent
            ORDER BY backup_date DESC
        `);

        if (statusResult.rows.length === 0) {
            return res.status(404).json({
                message: "Backup status not found."
            });
        }

        const status = statusResult.rows[0];

        const formatDate = (value) => {
            if (!value) {
                return "";
            }

            return new Date(value).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true
            });
        };


        // Backup Status
        const backupStatusData = [
            ["Backup Health", status.backup_health],
            ["Last Backup", formatDate(status.last_backup)],
            ["Restore Points", status.restore_points],
            ["Next Backup", formatDate(status.next_backup)],
            ["Destination", status.destination],
            ["Schedule", status.schedule],
            ["Retention", status.retention]
        ];


        // Recent Backups
        const recentBackupsData = [
            ["Date", "Size", "Result"]
        ];

        recentResult.rows.forEach((row) => {

            recentBackupsData.push([
                formatDate(row.backup_date),
                row.size,
                row.result
            ]);

        });


        // Workbook
        const workbook = XLSX.utils.book_new();


        // Backup Status sheet
        const statusSheet = XLSX.utils.aoa_to_sheet(
            backupStatusData
        );

        XLSX.utils.book_append_sheet(
            workbook,
            statusSheet,
            "Backup Status"
        );


        // Recent Backups sheet
        const recentSheet = XLSX.utils.aoa_to_sheet(
            recentBackupsData
        );

        XLSX.utils.book_append_sheet(
            workbook,
            recentSheet,
            "Recent Backups"
        );


        // Create Excel file
        const excelBuffer = XLSX.write(
            workbook,
            {
                type: "buffer",
                bookType: "xls"
            }
        );


        res.setHeader(
            "Content-Type",
            "application/vnd.ms-excel"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="backup-status.xls"'
        );

        res.setHeader(
            "Content-Length",
            excelBuffer.length
        );

        res.status(200).send(excelBuffer);

    } catch (error) {

        console.error(
            "Export Excel error:",
            error
        );

        res.status(500).json({
            message: "Failed to export Excel."
        });
    }
};


// EXPORT PDF
exports.exportPDF = async (req, res) => {
    try {

        const statusResult = await pool.query(`
            SELECT
                backup_health,
                last_backup,
                restore_points,
                next_backup,
                destination,
                schedule,
                retention
            FROM backup_status
            ORDER BY id DESC
            LIMIT 1
        `);

        const recentResult = await pool.query(`
            SELECT
                backup_date,
                size,
                result
            FROM backup_recent
            ORDER BY backup_date DESC
        `);

        if (statusResult.rows.length === 0) {
            return res.status(404).json({
                message: "Backup status not found."
            });
        }

        const status = statusResult.rows[0];


        const formatDate = (value) => {

            if (!value) {
                return "-";
            }

            return new Date(value).toLocaleString(
                "en-IN",
                {
                    dateStyle: "medium",
                    timeStyle: "short"
                }
            );
        };


        res.setHeader(
            "Content-Type",
            "application/pdf"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="backup-status.pdf"'
        );


        const doc = new PDFDocument({
            margin: 50
        });


        doc.pipe(res);


        // TITLE
        doc
            .fontSize(20)
            .text("Backup Status", {
                align: "center"
            });


        doc.moveDown(1);


        // BACKUP STATUS
        doc
            .fontSize(14)
            .text("Backup Status");


        doc.moveDown(0.5);


        doc
            .fontSize(11)
            .text(
                `Backup Health: ${status.backup_health}`
            )
            .text(
                `Last Backup: ${formatDate(status.last_backup)}`
            )
            .text(
                `Restore Points: ${status.restore_points}`
            )
            .text(
                `Next Backup: ${formatDate(status.next_backup)}`
            );


        doc.moveDown(1);


        // BACKUP CONFIGURATION
        doc
            .fontSize(14)
            .text("Backup Configuration");


        doc.moveDown(0.5);


        doc
            .fontSize(11)
            .text(
                `Destination: ${status.destination}`
            )
            .text(
                `Schedule: ${status.schedule}`
            )
            .text(
                `Retention: ${status.retention}`
            )
            .text(
                `Next Backup: ${formatDate(status.next_backup)}`
            );


        doc.moveDown(1);


        // RECENT BACKUPS
        doc
            .fontSize(14)
            .text("Recent Backups");


        doc.moveDown(0.5);


        doc
            .fontSize(10)
            .text(
                "Date                         Size              Result"
            );


        doc.moveDown(0.3);


        recentResult.rows.forEach((row) => {

            doc.text(
                `${formatDate(row.backup_date)}    ${row.size}    ${row.result}`
            );

            doc.moveDown(0.2);
        });


        doc.end();

    } catch (error) {

        console.error(
            "Export PDF error:",
            error
        );

        if (!res.headersSent) {
            res.status(500).json({
                message: "Failed to export PDF."
            });
        }
    }
};