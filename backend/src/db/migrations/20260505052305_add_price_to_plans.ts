import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('plans', (table) => {
    table.decimal('monthly_price', 10, 2).defaultTo(0.00);
    table.string('currency', 10).defaultTo('USD');
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('plans', (table) => {
    table.dropColumn('monthly_price');
    table.dropColumn('currency');
  });
}
