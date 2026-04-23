import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('meeting_id').references('id').inTable('meetings').onDelete('CASCADE').index();
    table.uuid('sender_id').references('id').inTable('participants').onDelete('SET NULL');
    table.text('content').notNullable();
    table.enum('type', ['text', 'file', 'system']).defaultTo('text');
    table.jsonb('metadata').defaultTo('{}');
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('messages');
}
