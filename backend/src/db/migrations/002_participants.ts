import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('participants', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('meeting_id').references('id').inTable('meetings').onDelete('CASCADE').index();
    table.integer('user_id').nullable().index(); // Nullable for guests
    table.string('name').notNullable();
    table.string('email').nullable();
    table.enum('role', ['host', 'co_host', 'presenter', 'participant']).defaultTo('participant');
    table.timestamp('joined_at').defaultTo(knex.fn.now());
    table.timestamp('left_at').nullable();
    table.string('connection_id').nullable(); // WebRTC/Socket connection ID
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('participants');
}
