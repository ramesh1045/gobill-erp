const { Pool } = require('pg');
const env = require('./env');

// Connection details always come from the environment (see .env.example).
// DATABASE_URL wins when it is set, which is what most hosts provide.
const pool = new Pool(
  env.DATABASE_URL
    ? { connectionString: env.DATABASE_URL, ssl: env.DB_SSL ? { rejectUnauthorized: false } : undefined }
    : {
        host: env.DB_HOST,
        port: env.DB_PORT,
        database: env.DB_NAME,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        ssl: env.DB_SSL ? { rejectUnauthorized: false } : undefined,
      }
);

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

pool
  .query('SELECT 1')
  .then(() => console.log('PostgreSQL connected'))
  .catch((err) => console.error('PostgreSQL connection failed:', err.message));

module.exports = pool;
