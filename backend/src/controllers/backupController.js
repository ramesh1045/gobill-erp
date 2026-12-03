const fs = require('fs');
const path = require('path');

const pool = require('../config/db');

const backupService =
    require('../services/backupService');

const auditLogsController =
    require('./auditLogsController');


// MANUAL BACKUP
exports.createManualBackup = async (req, res) => {

    try {

        const backup =
            await backupService.createBackup();


        const userId =
            req.user?.id || null;

        const userName =
            req.user?.name ||
            req.user?.email ||
            'System';


        const result =
            await pool.query(
                `
                INSERT INTO backup_logs
                (
                    backup_type,
                    file_name,
                    file_path,
                    file_size,
                    status,
                    created_by,
                    created_by_name
                )
                VALUES
                (
                    'MANUAL',
                    $1,
                    $2,
                    $3,
                    'Completed',
                    $4,
                    $5
                )
                RETURNING *
                `,
                [
                    backup.fileName,
                    backup.filePath,
                    backup.fileSize,
                    userId,
                    userName
                ]
            );


        await auditLogsController.createAuditLog({
            user_id: userId,
            user_name: userName,
            action_type: 'BACKUP_CREATED',
            module_name: 'Backup',
            description:
                `Manual backup created: ${backup.fileName}`
        });


        res.json({
            message:
                'Manual backup created successfully',

            backup:
                result.rows[0]
        });


    } catch (error) {

        console.error(
            'Manual backup error:',
            error
        );


        try {

            await pool.query(
                `
                INSERT INTO backup_logs
                (
                    backup_type,
                    status,
                    error_message
                )
                VALUES
                (
                    'MANUAL',
                    'Failed',
                    $1
                )
                `,
                [error.message]
            );

        } catch (dbError) {

            console.error(
                'Backup error log failed:',
                dbError
            );
        }


        res.status(500).json({
            message:
                'Manual backup failed',

            error:
                error.message
        });
    }
};


// GET ALL BACKUPS
exports.getBackups = async (req, res) => {

    try {

        const result =
            await pool.query(`
                SELECT *
                FROM backup_logs
                ORDER BY created_at DESC
            `);


        res.json({
            message:
                'Backup history fetched successfully',

            count:
                result.rows.length,

            backups:
                result.rows
        });


    } catch (error) {

        res.status(500).json({
            message:
                'Failed to fetch backup history',

            error:
                error.message
        });
    }
};


// GET BACKUP BY ID
exports.getBackupById = async (req, res) => {

    try {

        const { id } =
            req.params;


        const result =
            await pool.query(
                `
                SELECT *
                FROM backup_logs
                WHERE id = $1
                `,
                [id]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({
                message:
                    'Backup not found'
            });
        }


        res.json(
            result.rows[0]
        );


    } catch (error) {

        res.status(500).json({
            message:
                'Failed to fetch backup',

            error:
                error.message
        });
    }
};


// DOWNLOAD BACKUP
exports.downloadBackup = async (req, res) => {

    try {

        const { id } =
            req.params;


        const result =
            await pool.query(
                `
                SELECT *
                FROM backup_logs
                WHERE id = $1
                AND status = 'Completed'
                `,
                [id]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({
                message:
                    'Backup not found'
            });
        }


        const backup =
            result.rows[0];


        if (!fs.existsSync(backup.file_path)) {

            return res.status(404).json({
                message:
                    'Backup file does not exist'
            });
        }


        res.download(
            backup.file_path,
            backup.file_name
        );


    } catch (error) {

        res.status(500).json({
            message:
                'Failed to download backup',

            error:
                error.message
        });
    }
};

exports.restoreBackup = async (req, res) => {

    try {

        const { id } =
            req.params;


        const result =
            await pool.query(
                `
                SELECT *
                FROM backup_logs
                WHERE id = $1
                AND status = 'Completed'
                `,
                [id]
            );


        if (result.rows.length === 0) {

            return res.status(404).json({
                message:
                    'Backup not found'
            });
        }


        const backup =
            result.rows[0];


        if (!fs.existsSync(
            backup.file_path
        )) {

            return res.status(404).json({
                message:
                    'Backup file does not exist'
            });
        }


        const restoreResult =
            await backupService.restoreBackup(
                backup.file_path
            );


        const userId =
            req.user?.id || null;

        const userName =
            req.user?.name ||
            req.user?.email ||
            'Admin';


        await auditLogsController.createAuditLog({
            user_id: userId,
            user_name: userName,
            action_type: 'BACKUP_RESTORED',
            module_name: 'Backup',
            record_id: backup.id,
            description:
                `Database restored from ${backup.file_name}`
        });


        res.json({
            message:
                'Database restored successfully',

            backup:
                backup.file_name
        });


    } catch (error) {

        console.error(
            'Restore error:',
            error
        );


        res.status(500).json({
            message:
                'Database restore failed',

            error:
                error.message
        });
    }
};