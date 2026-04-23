import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Recordings Table
  await knex.schema.createTable('recordings', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('meeting_id').references('id').inTable('meetings').onDelete('CASCADE').index();
    table.string('storage_path').notNullable();
    table.integer('duration_seconds').nullable();
    table.bigInteger('size_bytes').nullable();
    table.enum('status', ['processing', 'ready', 'error', 'deleted']).defaultTo('processing');
    table.timestamps(true, true);
  });

  
}

export async function down(knex: Knex): Promise<void> {
 
  await knex.schema.dropTableIfExists('recordings');
}
