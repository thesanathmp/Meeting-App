import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('meetings', (table) => {
    table.integer('tenant_id').index();
    table.string('guest_link_token', 500).nullable().unique();
    table.timestamp('guest_link_expires_at').nullable();
    table.boolean('guest_link_revoked').defaultTo(false);
    table.integer('host_grace_period_seconds').defaultTo(120);
    table.boolean('annotation_enabled').defaultTo(true);
    table.boolean('annotation_internal_only').defaultTo(false);
    table.integer('max_participants_override').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('meetings', (table) => {
    table.dropColumn('tenant_id');
    table.dropColumn('guest_link_token');
    table.dropColumn('guest_link_expires_at');
    table.dropColumn('guest_link_revoked');
    table.dropColumn('host_grace_period_seconds');
    table.dropColumn('annotation_enabled');
    table.dropColumn('annotation_internal_only');
    table.dropColumn('max_participants_override');
  });
}
