import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('meeting_features', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('meeting_id').references('id').inTable('meetings').onDelete('CASCADE').index();
    table.string('feature_key', 100).notNullable();
    table.boolean('is_enabled').defaultTo(true);
    table.jsonb('settings').defaultTo('{}');
    table.timestamps(true, true);
    table.unique(['meeting_id', 'feature_key']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('meeting_features');
}
