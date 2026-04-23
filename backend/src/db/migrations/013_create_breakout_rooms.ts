import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // 1. Create breakout_rooms table
  await knex.schema.createTable('breakout_rooms', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('parent_meeting_id').references('id').inTable('meetings').onDelete('CASCADE').index();
    table.string('title').notNullable();
    table.integer('room_index').notNullable();
    table.enum('status', ['pending', 'active', 'ended']).defaultTo('pending');
    table.timestamps(true, true);
  });

  // 2. Update participants table to track room assignment and initial media states
  await knex.schema.alterTable('participants', (table) => {
    table.uuid('breakout_room_id').nullable().references('id').inTable('breakout_rooms').onDelete('SET NULL').index();
    table.boolean('is_audio_muted').defaultTo(false);
    table.boolean('is_video_muted').defaultTo(false);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('participants', (table) => {
    table.dropColumn('breakout_room_id');
    table.dropColumn('is_audio_muted');
    table.dropColumn('is_video_muted');
  });
  await knex.schema.dropTableIfExists('breakout_rooms');
}
