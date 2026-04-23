import type { Knex } from 'knex';
import bcrypt from 'bcrypt';

export async function seed(knex: Knex): Promise<void> {
  // 1. Deleting existing seed data to prevent duplicates (optional, but safer for dev)
  // await knex('users').where('email', 'admin@platform.com').del();
  // await knex('tenants').where('slug', 'system').del();

  const SALT_ROUNDS = 10;
  const adminPassword = 'Admin@123';
  const hashedPassword = await bcrypt.hash(adminPassword, SALT_ROUNDS);

  // 2. Insert System Tenant
  const [tenant] = await knex('tenants')
    .insert({
      name: 'System Platform',
      slug: 'system',
      region: 'global',
      is_active: true,
      settings: JSON.stringify({ description: 'Root platform tenant' }),
    })
    .onConflict('slug')
    .merge()
    .returning('*');

  // 3. Insert Superadmin User
  await knex('users')
    .insert({
      tenant_id: tenant.id,
      email: 'admin@platform.com',
      password_hash: hashedPassword,
      name: 'Platform Superadmin',
      role: 'superadmin',
      is_internal: true,
      is_active: true,
    })
    .onConflict('email')
    .merge();

  console.log('✅ Seed completed: System Tenant and Superadmin user created.');
  console.log('📧 Email: admin@platform.com');
  console.log('🔑 Password: Admin@123');
}
