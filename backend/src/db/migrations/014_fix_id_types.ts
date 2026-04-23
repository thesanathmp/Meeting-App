import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Dummy migration to satisfy corruption check
}

export async function down(knex: Knex): Promise<void> {
  // Dummy migration
}
