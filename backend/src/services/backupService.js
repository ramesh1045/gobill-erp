const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');

// pg_dump / psql are taken from PATH unless PG_BIN_DIR points at the
// PostgreSQL bin folder (e.g. "C:\\Program Files\\PostgreSQL\\17\\bin" on Windows).
const pgBinary = (name) => {
    const exe = process.platform === 'win32' ? `${name}.exe` : name;
    return env.PG_BIN_DIR ? path.join(env.PG_BIN_DIR, exe) : exe;
};

const PG_DUMP_PATH = pgBinary('pg_dump');
const PSQL_PATH = pgBinary('psql');


const backupDirectory = path.join(
    __dirname,
    '../backups'
);


// Create backup folder if not exists
if (!fs.existsSync(backupDirectory)) {
    fs.mkdirSync(backupDirectory, {
        recursive: true
    });
}


// Get database configuration
const getDatabaseConfig = () => {

    const connectionString =
        env.DATABASE_URL;

    if (connectionString) {
        return {
            connectionString
        };
    }

    return {
        host: env.DB_HOST,
        port: env.DB_PORT,
        database: env.DB_NAME,
        user: env.DB_USER,
        password: env.DB_PASSWORD
    };
};


// MANUAL BACKUP
exports.createBackup = () => {

    return new Promise((resolve, reject) => {

        const config = getDatabaseConfig();

        const timestamp =
            new Date()
                .toISOString()
                .replace(/[:.]/g, '-');

        const fileName =
            `gobill-backup-${timestamp}.sql`;

        const filePath =
            path.join(backupDirectory, fileName);


        const args = [];

        if (config.connectionString) {

            args.push(
                config.connectionString
            );

        } else {

            args.push(
                '-h',
                config.host,
                '-p',
                String(config.port),
                '-U',
                config.user,
                '-d',
                config.database,
                '-F',
                'p',
                '-f',
                filePath
            );
        }


        if (config.connectionString) {

            args.push(
                '-F',
                'p',
                '-f',
                filePath
            );
        }


        const dumpProcess =
            spawn(PG_DUMP_PATH, args, {
                env: {
                    ...process.env,

                    PGPASSWORD:
                        config.password ||
                        process.env.DB_PASSWORD ||
                        ''
                }
            });


        let errorOutput = '';


        dumpProcess.stderr.on(
            'data',
            (data) => {
                errorOutput += data.toString();
            }
        );


        dumpProcess.on(
            'error',
            (error) => {

                reject(error);
            }
        );


        dumpProcess.on(
            'close',
            (code) => {

                if (code !== 0) {

                    return reject(
                        new Error(
                            errorOutput ||
                            `pg_dump failed with code ${code}`
                        )
                    );
                }


                if (!fs.existsSync(filePath)) {

                    return reject(
                        new Error(
                            'Backup file was not created'
                        )
                    );
                }


                const stats =
                    fs.statSync(filePath);


                resolve({
                    fileName,
                    filePath,
                    fileSize: stats.size
                });
            }
        );
    });
};

exports.restoreBackup = (filePath) => {

    return new Promise((resolve, reject) => {

        const config =
            getDatabaseConfig();


        if (!fs.existsSync(filePath)) {

            return reject(
                new Error(
                    'Backup file does not exist'
                )
            );
        }


        const args = [];


        if (config.connectionString) {

            args.push(
                config.connectionString
            );

        } else {

            args.push(
                '-h',
                config.host,

                '-p',
                String(config.port),

                '-U',
                config.user,

                '-d',
                config.database
            );
        }


        // Backups are plain SQL, so they are restored with psql (not pg_restore).
        // ON_ERROR_STOP makes a broken file fail loudly instead of half-restoring.
        args.push(
            '-v',
            'ON_ERROR_STOP=1',
            '-f',
            filePath
        );


        const restoreProcess =
            spawn(PSQL_PATH, args, {
                    env: {
                        ...process.env,

                        PGPASSWORD:
                            config.password ||
                            process.env.DB_PASSWORD ||
                            ''
                    }
                }
            );


        let errorOutput = '';


        restoreProcess.stderr.on(
            'data',
            (data) => {

                errorOutput +=
                    data.toString();
            }
        );


        restoreProcess.on(
            'error',
            (error) => {

                reject(error);
            }
        );


        restoreProcess.on(
            'close',
            (code) => {

                if (code !== 0) {

                    return reject(
                        new Error(
                            errorOutput ||
                            `Restore failed with code ${code}`
                        )
                    );
                }


                resolve({
                    success: true,
                    message:
                        'Database restored successfully'
                });
            }
        );
    });
};