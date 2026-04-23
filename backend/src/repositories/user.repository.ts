import type { Knex } from 'knex';
import db from "../core/database.js";

/**
 * Creates a new user. Supports optional transaction.
 */
export async function createUser(data: any, trx?: Knex.Transaction) {
  const query = (trx || db)('users');
  const [user] = await query.insert({
    email: data.email,
    password_hash: data.password_hash,
    name: data.name,
    tenant_id: data.tenant_id,
    role: data.role ?? 'member',
    is_internal: true,
  })
  .returning('*');

  return user;
}

/**
 * Checks if a user with the given email exists.
 */
export async function emailExists(email: string, trx?: Knex.Transaction) {
  const query = (trx || db)('users');
  const user = await query.where({ email }).first();
  return !!user;
}

/**
 * Finds a user by their email address.
 */
export async function findUserByEmail(email: string, trx?: Knex.Transaction) {
  const query = (trx || db)('users');
  return query.where({ email }).first();
}

/**
 * Lists all users belonging to a specific tenant.
 */
export async function listUsersByTenant(tenant_id: number) {
  return db('users')
    .where({ tenant_id: tenant_id })
    .select('id', 'email', 'name', 'role', 'is_active', 'last_login_at', 'created_at', 'tenant_id')
    .orderBy('id', 'asc');
}

/**
 * Updates a user record, restricted to a specific tenant.
 */
export async function updateUser(id: number, tenant_id: number, data: any) {
  const [user] = await db('users')
    .where({ id, tenant_id: tenant_id })
    .update({
      ...data,
      updated_at: db.fn.now(),
    })
    .returning('*');
  return user;
}

/**
 * Deletes a user record, restricted to a specific tenant.
 */
export async function deleteUser(id: number, tenant_id: number) {
  return db('users')
    .where({ id, tenant_id: tenant_id })
    .del();
}

/**
 * Finds a specific user by ID within a tenant.
 */
export async function findUserById(id: number, tenant_id: number) {
  return db('users')
    .where({ id, tenant_id: tenant_id })
    .first();
}