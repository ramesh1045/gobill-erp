const cron = require('node-cron');

const backupService =
    require('./backupService');

const pool =
    require('../config/db');


const auditLogController =
    require('../controllers/auditLogsController');


const env =
    require('../config/env');


const startAutoBackup =
    () => {

        if (!env.AUTO_BACKUP_ENABLED) {
            console.log('Automatic backups are disabled (AUTO_BACKUP_ENABLED=false).');
            return;
        }

        // Default: every day at 2:00 AM. Override with AUTO_BACKUP_CRON.
        cron.schedule(
            env.AUTO_BACKUP_CRON,
            async () => {

                console.log(
                    'Starting automatic database backup...'
                );


                try {

                    const backup =
                        await backupService.createBackup();


                    await pool.query(
                        `
                        INSERT INTO backup_logs
                        (
                            backup_type,
                            file_name,
                            file_path,
                            file_size,
                            status,
                            created_by_name
                        )
                        VALUES
                        (
                            'AUTO',
                            $1,
                            $2,
                            $3,
                            'Completed',
                            'System'
                        )
                        `,
                        [
                            backup.fileName,
                            backup.filePath,
                            backup.fileSize
                        ]
                    );


                    await auditLogController.createAuditLog({
                        action_type:
                            'BACKUP_CREATED',

                        module_name:
                            'Backup',

                        description:
                            `Automatic backup created: ${backup.fileName}`
                    });


                    console.log(
                        'Automatic backup completed:',
                        backup.fileName
                    );


                } catch (error) {

                    console.error(
                        'Automatic backup failed:',
                        error.message
                    );


                    await pool.query(
                        `
                        INSERT INTO backup_logs
                        (
                            backup_type,
                            status,
                            error_message,
                            created_by_name
                        )
                        VALUES
                        (
                            'AUTO',
                            'Failed',
                            $1,
                            'System'
                        )
                        `,
                        [error.message]
                    );
                }
            },
            {
                timezone:
                    'Asia/Kolkata'
            }
        );


        console.log(
            'Automatic backup scheduler started'
        );
    };


module.exports = {
    startAutoBackup
};