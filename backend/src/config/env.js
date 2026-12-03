require('dotenv').config({ quiet: true });

// Central place for configuration. Anything secret must come from .env,
// never from the source code.

const toBool = (value) => ['1', 'true', 'yes'].includes(String(value || '').toLowerCase());

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,

  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',

  DATABASE_URL: process.env.DATABASE_URL,
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: Number(process.env.DB_PORT) || 5432,
  DB_NAME: process.env.DB_NAME || 'gobill_erp',
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD,
  DB_SSL: toBool(process.env.DB_SSL),

  // Comma separated list, e.g. "http://localhost:8080,https://app.gobill.in"
  CORS_ORIGINS: (process.env.CORS_ORIGINS || 'http://localhost:8080,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  // Leave empty to use pg_dump / psql from PATH.
  PG_BIN_DIR: process.env.PG_BIN_DIR || '',
  AUTO_BACKUP_CRON: process.env.AUTO_BACKUP_CRON || '0 2 * * *',
  AUTO_BACKUP_ENABLED: process.env.AUTO_BACKUP_ENABLED !== 'false',
};

const missing = ['JWT_SECRET'].filter((key) => !env[key]);
if (!env.DATABASE_URL && !env.DB_PASSWORD) missing.push('DB_PASSWORD (or DATABASE_URL)');

if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  console.error('Copy .env.example to .env and fill in the values.');
  process.exit(1);
}

if (env.JWT_SECRET.length < 32) {
  console.warn('JWT_SECRET is shorter than 32 characters. Use a long random value in production.');
}

module.exports = env;
