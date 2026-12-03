module.exports = {

  version: 1,

  name: '001_create_module_settings',

  up: async (client) => {

    await client.query(`
      CREATE TABLE IF NOT EXISTS module_settings (

        id SERIAL PRIMARY KEY,

        module_code VARCHAR(100) UNIQUE NOT NULL,

        module_name VARCHAR(150) NOT NULL,

        status VARCHAR(30) DEFAULT 'Disabled',

        enabled_at TIMESTAMP,

        disabled_at TIMESTAMP,

        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

      );
    `);

  }

};