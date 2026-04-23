import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Plans table — defines feature limits per tier
  await knex.schema.createTable('plans', (table) => {
    table.increments('id').primary();
    table.string('name', 100).unique().notNullable();
    table.string('display_name', 200).notNullable();
    table.integer('max_participants').defaultTo(10);
    table.integer('max_concurrent_meetings').defaultTo(1);
    table.integer('max_breakout_rooms').defaultTo(0);
    table.boolean('recording_enabled').defaultTo(false);
    table.boolean('messaging_enabled').defaultTo(false);
    table.boolean('screen_share_enabled').defaultTo(true);
    table.boolean('guest_access_enabled').defaultTo(false);
    table.string('price_tier', 50).defaultTo('free');
    table.jsonb('features').defaultTo('{}');
    table.timestamps(true, true);
  });

  // Tenants table — each organization
  await knex.schema.createTable('tenants', (table) => {
    table.increments('id').primary();
    table.string('name', 255).notNullable();
    table.string('slug', 100).unique().notNullable();
    table.string('region', 50).defaultTo('global');
    table.boolean('is_active').defaultTo(true);
    table.integer('plan_id').references('id').inTable('plans').onDelete('SET NULL');
    table.jsonb('settings').defaultTo('{}');
    table.timestamps(true, true);
  });

  // Seed default plans
  await knex('plans').insert([
    {
      name: 'free',
      display_name: 'Free',
      max_participants: 10,
      max_concurrent_meetings: 1,
      max_breakout_rooms: 0,
      recording_enabled: false,
      messaging_enabled: false,
      screen_share_enabled: true,
      guest_access_enabled: false,
      price_tier: 'free',
    },
    {
      name: 'pro',
      display_name: 'Professional',
      max_participants: 50,
      max_concurrent_meetings: 5,
      max_breakout_rooms: 5,
      recording_enabled: true,
      messaging_enabled: true,
      screen_share_enabled: true,
      guest_access_enabled: true,
      price_tier: 'pro',
    },
    {
      name: 'enterprise',
      display_name: 'Enterprise',
      max_participants: 500,
      max_concurrent_meetings: 50,
      max_breakout_rooms: 20,
      recording_enabled: true,
      messaging_enabled: true,
      screen_share_enabled: true,
      guest_access_enabled: true,
      price_tier: 'enterprise',
    },
  ]);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('tenants');
  await knex.schema.dropTableIfExists('plans');
}
