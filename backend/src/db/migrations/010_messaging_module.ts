import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Channels
  await knex.schema.createTable('channels', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.integer('tenant_id').notNullable().index();
    table.string('name', 255).notNullable();
    table.text('description').nullable();
    table.enum('type', ['tenant_wide', 'context', 'private']).defaultTo('tenant_wide');
    table.string('context_type', 100).nullable(); // e.g., 'crm', 'project'
    table.string('context_id', 255).nullable(); // external reference
    table.boolean('is_archived').defaultTo(false);
    table.integer('created_by').notNullable();
    table.timestamps(true, true);
  });

  // Channel Members
  await knex.schema.createTable('channel_members', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('channel_id').references('id').inTable('channels').onDelete('CASCADE').index();
    table.integer('user_id').notNullable().index();
    table.enum('role', ['admin', 'member']).defaultTo('member');
    table.timestamp('joined_at').defaultTo(knex.fn.now());
    table.unique(['channel_id', 'user_id']);
  });

  // Channel Messages (supports threads via parent_id)
  await knex.schema.createTable('channel_messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('channel_id').references('id').inTable('channels').onDelete('CASCADE').index();
    table.integer('sender_id').notNullable().index();
    table.text('content').notNullable();
    table.enum('type', ['text', 'file', 'meeting_link', 'system']).defaultTo('text');
    table.uuid('parent_id').nullable().index(); // thread reply
    table.jsonb('metadata').defaultTo('{}');
    table.boolean('is_deleted').defaultTo(false);
    table.timestamps(true, true);
  });

  // Direct Messages
  await knex.schema.createTable('direct_messages', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.integer('tenant_id').notNullable().index();
    table.integer('sender_id').notNullable().index();
    table.integer('recipient_id').notNullable().index();
    table.text('content').notNullable();
    table.enum('type', ['text', 'file', 'meeting_link', 'system']).defaultTo('text');
    table.jsonb('metadata').defaultTo('{}');
    table.timestamp('read_at').nullable();
    table.boolean('is_deleted').defaultTo(false);
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('direct_messages');
  await knex.schema.dropTableIfExists('channel_messages');
  await knex.schema.dropTableIfExists('channel_members');
  await knex.schema.dropTableIfExists('channels');
}
