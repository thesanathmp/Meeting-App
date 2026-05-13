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
 * Lists users belonging to a specific tenant with pagination.
 */
export async function listUsersByTenant(tenant_id: number, page: number = 1, limit: number = 10) {
  const offset = (page - 1) * limit;

  const usersQuery = db('users')
    .where({ tenant_id })
    .select('id', 'email', 'name', 'role', 'is_active', 'status', 'last_login_at', 'created_at', 'tenant_id', 'avatar_url')
    .orderBy('id', 'asc')
    .limit(limit)
    .offset(offset);

  const countQuery = db('users')
    .where({ tenant_id })
    .count('id as total')
    .first();

  const [users, countData] = await Promise.all([usersQuery, countQuery]);
  
  return {
    users,
    total: parseInt(countData?.total as string) || 0
  };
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
export async function findUserById(id: number, tenant_id: number, trx?: Knex.Transaction) {
  const query = (trx || db)('users');
  return query.where({ id, tenant_id: tenant_id }).first();
}

/**
 * Searches for users within a tenant by name or email.
 */
export async function searchUsers(tenant_id: number, query: string) {
  return db('users')
    .where('tenant_id', tenant_id)
    .andWhere(function() {
      this.where('name', 'ilike', `%${query}%`)
          .orWhere('email', 'ilike', `%${query}%`);
    })
    .select('id', 'email', 'name', 'role', 'avatar_url', 'created_at')
    .limit(10);
}

/**
 * Updates a user's presence status (online, offline, in_meeting).
 */
export async function updateUserStatus(id: number, status: string) {
  return db('users')
    .where({ id })
    .update({ 
      status, 
      last_active_at: db.fn.now(),
      updated_at: db.fn.now() 
    })
    .returning(['id', 'status', 'last_active_at']);
}

/**
 * Finds a user by reset token that hasn't expired.
 */
export async function findUserByResetToken(token: string) {
  return db('users')
    .where({ reset_password_token: token })
    .andWhere('reset_password_expires', '>', db.fn.now())
    .first();
}

/**
 * Updates a user's password and clears their reset token.
 */
export async function updateUserPassword(id: number, password_hash: string) {
  return db('users')
    .where({ id })
    .update({
      password_hash,
      reset_password_token: null,
      reset_password_expires: null,
      updated_at: db.fn.now(),
    });
}