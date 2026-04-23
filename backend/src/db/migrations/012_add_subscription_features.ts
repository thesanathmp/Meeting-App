import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('plans', (table) => {
    table.integer('audit_log_storage_days').defaultTo(60);
    table.integer('total_users_limit').defaultTo(10);
    table.integer('session_time_limit_mins').defaultTo(60);
    table.integer('grace_period_secs').defaultTo(300);
    table.boolean('restrict_external_participants').defaultTo(false);
  });

  // Update existing plans with better defaults
  await knex('plans').where('name', 'free').update({
    audit_log_storage_days: 60,
    total_users_limit: 10,
    session_time_limit_mins: 60,
    grace_period_secs: 300,
    restrict_external_participants: false,
  });

  await knex('plans').where('name', 'pro').update({
    audit_log_storage_days: 180,
    total_users_limit: 100,
    session_time_limit_mins: 480, // 8 hours
    grace_period_secs: 600,
    restrict_external_participants: false,
  });

  await knex('plans').where('name', 'enterprise').update({
    audit_log_storage_days: 365,
    total_users_limit: 5000,
    session_time_limit_mins: 1440, // 24 hours
    grace_period_secs: 1200,
    restrict_external_participants: true,
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('plans', (table) => {
    table.dropColumn('audit_log_storage_days');
    table.dropColumn('total_users_limit');
    table.dropColumn('session_time_limit_mins');
    table.dropColumn('grace_period_secs');
    table.dropColumn('restrict_external_participants');
  });
}
