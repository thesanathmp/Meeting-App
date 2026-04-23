import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Notifications
  await knex.schema.createTable('notifications', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.integer('tenant_id').notNullable().index();
    table.integer('user_id').notNullable().index();
    table.enum('type', ['email', 'in_app', 'push']).defaultTo('in_app');
    table.string('title', 500).notNullable();
    table.text('body').nullable();
    table.jsonb('data').defaultTo('{}');
    table.timestamp('read_at').nullable();
    table.timestamps(true, true);
  });

  // Data Retention Policies
  await knex.schema.createTable('data_retention_policies', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id').notNullable().index();
    table.string('entity_type', 100).notNullable(); // 'chat', 'meetings', 'recordings', 'audit_logs'
    table.integer('retention_days').notNullable().defaultTo(365);
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);
    table.unique(['tenant_id', 'entity_type']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('data_retention_policies');
  await knex.schema.dropTableIfExists('notifications');
}
