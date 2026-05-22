import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
}

export async function down(knex: Knex): Promise<void> {
  // We usually don't drop pgcrypto as other things might depend on it
}
