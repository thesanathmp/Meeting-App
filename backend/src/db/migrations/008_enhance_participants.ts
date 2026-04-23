import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('participants', (table) => {
    table.boolean('is_guest').defaultTo(false);
    table.boolean('is_co_host').defaultTo(false);
    table.integer('tenant_id').index();
    table.string('invite_token', 500).nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('participants', (table) => {
    table.dropColumn('is_guest');
    table.dropColumn('is_co_host');
    table.dropColumn('tenant_id');
    table.dropColumn('invite_token');
  });
}
