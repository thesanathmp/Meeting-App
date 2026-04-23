import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('meetings', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('title').notNullable();
    table.text('description');
    table.integer('host_id').notNullable().index();
    table.integer('tenant_id').notNullable().index();
    table.enum('status', ['scheduled', 'live', 'ended', 'cancelled']).defaultTo('scheduled');
    table.timestamp('start_time');
    table.timestamp('end_time');
    table.jsonb('settings').defaultTo('{}');
    table.string('time_zone').defaultTo('UTC');
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('meetings');
}
