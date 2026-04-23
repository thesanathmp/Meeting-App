import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id').notNullable().index();
    table.string('email', 255).unique().notNullable();
    table.string('password_hash', 500).notNullable();
    table.string('name', 255).notNullable();
    table.string('role', 50).defaultTo('member');
    table
      .boolean('is_internal')
      .defaultTo(true)
      .comment('true = internal user, false = external/guest');
    table.boolean('is_active').defaultTo(true);
    table.timestamp('last_login_at').nullable();
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('users');
}
