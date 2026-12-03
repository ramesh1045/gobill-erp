const pool = require("../config/db");


// GET BACKUP SETTINGS
exports.getBackupSettings = async (req, res) => {
    try {

        const result = await pool.query(`
            SELECT
                id,
                backup_health,
                auto_backup,
                local_backup_path,
                local_backups,
                frequency,
                next_run,
                retention,
                automatic_backups,
                last_backup,
                last_backup_size,
                google_drive_email,
                google_drive_status,
                google_drive_last_sync,
                google_drive_connected,
                onedrive_status,
                onedrive_connection,
                onedrive_last_sync,
                onedrive_connected
            FROM backup_settings
            ORDER BY id DESC
            LIMIT 1
        `);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Backup settings not found."
            });
        }

        const row = result.rows[0];


        const cloudConnections =
            Number(row.google_drive_connected) +
            Number(row.onedrive_connected);


        res.status(200).json({

            backupHealth: row.backup_health,

            autoBackup: row.auto_backup,

            cloudConnections: `${cloudConnections} of 2`,

            nextBackup: row.next_run,

            retention: row.retention,


            localBackup: {
                path: row.local_backup_path,
                enabled: row.local_backups
            },


            autoBackupSchedule: {
                frequency: row.frequency,
                nextRun: row.next_run,
                retention: row.retention,
                automaticBackups: row.automatic_backups,
                lastBackup: row.last_backup,
                lastBackupSize: row.last_backup_size
            },


            cloudBackup: {

                googleDrive: {
                    email: row.google_drive_email,
                    status: row.google_drive_status,
                    lastSync: row.google_drive_last_sync,
                    connected: row.google_drive_connected
                },

                oneDrive: {
                    status: row.onedrive_status,
                    connection: row.onedrive_connection,
                    lastSync: row.onedrive_last_sync,
                    connected: row.onedrive_connected
                }

            }

        });

    } catch (error) {

        console.error(
            "Get backup settings error:",
            error
        );

        res.status(500).json({
            message: "Failed to fetch backup settings."
        });
    }
};



// UPDATE LOCAL BACKUPS
exports.updateLocalBackups = async (req, res) => {
    try {

        const { localBackups } = req.body;

        if (typeof localBackups !== "boolean") {
            return res.status(400).json({
                message: "localBackups must be true or false."
            });
        }


        const result = await pool.query(`
            UPDATE backup_settings
            SET local_backups = $1
            WHERE id = (
                SELECT id
                FROM backup_settings
                ORDER BY id DESC
                LIMIT 1
            )
            RETURNING *
        `, [
            localBackups
        ]);


        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Backup settings not found."
            });
        }


        res.status(200).json({
            message: "Local backups updated successfully.",
            localBackups: result.rows[0].local_backups
        });

    } catch (error) {

        console.error(
            "Update local backups error:",
            error
        );

        res.status(500).json({
            message: "Failed to update local backups."
        });
    }
};



// UPDATE AUTOMATIC BACKUPS
exports.updateAutomaticBackups = async (req, res) => {
    try {

        const { automaticBackups } = req.body;

        if (typeof automaticBackups !== "boolean") {
            return res.status(400).json({
                message: "automaticBackups must be true or false."
            });
        }


        const result = await pool.query(`
            UPDATE backup_settings
            SET
                automatic_backups = $1,
                auto_backup = $1
            WHERE id = (
                SELECT id
                FROM backup_settings
                ORDER BY id DESC
                LIMIT 1
            )
            RETURNING *
        `, [
            automaticBackups
        ]);


        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Backup settings not found."
            });
        }


        res.status(200).json({
            message: "Automatic backups updated successfully.",
            automaticBackups:
                result.rows[0].automatic_backups
        });

    } catch (error) {

        console.error(
            "Update automatic backups error:",
            error
        );

        res.status(500).json({
            message: "Failed to update automatic backups."
        });
    }
};



// UPDATE GOOGLE DRIVE CONNECTION
exports.updateGoogleDrive = async (req, res) => {
    try {

        const { connected } = req.body;

        if (typeof connected !== "boolean") {
            return res.status(400).json({
                message: "connected must be true or false."
            });
        }


        const result = await pool.query(`
            UPDATE backup_settings
            SET google_drive_connected = $1
            WHERE id = (
                SELECT id
                FROM backup_settings
                ORDER BY id DESC
                LIMIT 1
            )
            RETURNING *
        `, [
            connected
        ]);


        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Backup settings not found."
            });
        }


        res.status(200).json({
            message: "Google Drive connection updated successfully.",
            connected:
                result.rows[0].google_drive_connected
        });

    } catch (error) {

        console.error(
            "Update Google Drive error:",
            error
        );

        res.status(500).json({
            message: "Failed to update Google Drive connection."
        });
    }
};



// UPDATE ONEDRIVE CONNECTION
exports.updateOneDrive = async (req, res) => {
    try {

        const { connected } = req.body;

        if (typeof connected !== "boolean") {
            return res.status(400).json({
                message: "connected must be true or false."
            });
        }


        const result = await pool.query(`
            UPDATE backup_settings
            SET
                onedrive_connected = $1,
                onedrive_connection =
                    CASE
                        WHEN $1 = TRUE
                        THEN 'Connected'
                        ELSE 'Not connected'
                    END
            WHERE id = (
                SELECT id
                FROM backup_settings
                ORDER BY id DESC
                LIMIT 1
            )
            RETURNING *
        `, [
            connected
        ]);


        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Backup settings not found."
            });
        }


        res.status(200).json({
            message: "OneDrive connection updated successfully.",
            connected:
                result.rows[0].onedrive_connected
        });

    } catch (error) {

        console.error(
            "Update OneDrive error:",
            error
        );

        res.status(500).json({
            message: "Failed to update OneDrive connection."
        });
    }
};