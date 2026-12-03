exports.up = async (knex) => {
  await knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.string('employee_id');
    table.string('user_name').notNullable();
    table.string('login_id').notNullable().unique();
    table.string('password').notNullable();
    table.string('role').notNullable();
    table.string('department');
    table.string('mobile');
    table.string('email');
    table.integer('branch_id').references('id').inTable('branches').onDelete('SET NULL');
    table.string('profile_photo_url');
    table.string('status').notNullable().defaultTo('Active');
    table.timestamps(true, true);
  });
};

exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('users');
};