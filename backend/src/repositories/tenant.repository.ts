import type { Knex } from 'knex';
import db from '../core/database.js';

export interface CreateTenantData {
  name: string;
  slug: string;
  plan_id?: number | null;
  region?: string;
  settings?: any;
}

/**
 * Creates a new tenant record in the database.
 * Supports optional transaction for atomic operations.
 */
export async function createTenant(data: CreateTenantData, trx?: Knex.Transaction) {
  const query = (trx || db)('tenants');
  const [tenant] = await query.insert({
    name: data.name,
    slug: data.slug,
    plan_id: data.plan_id,
    region: data.region || 'global',
    settings: data.settings || {},
  }).returning('*');
  
  return tenant;
}

/**
 * Retrieves a tenant by its unique slug (domain).
 */
export async function getTenantBySlug(slug: string, trx?: Knex.Transaction) {
  const query = (trx || db)('tenants');
  return query.where({ slug }).first();
}

/**
 * Retrieves a tenant by its primary ID.
 */
export async function getTenantById(id: number, trx?: Knex.Transaction) {
  const query = (trx || db)('tenants');
  return query.where({ id }).first();
}
/**
 * Retrieves a tenant by ID along with its associated subscription plan features.
 */
export async function getTenantWithPlan(id: number, trx?: Knex.Transaction) {
  const query = (trx || db)('tenants');
  return query
    .where('tenants.id', id)
    .leftJoin('plans', 'tenants.plan_id', 'plans.id')
    .select(
      'tenants.*',
      'plans.name as plan_name',
      'plans.max_participants',
      'plans.max_concurrent_meetings',
      'plans.session_time_limit_mins',
      'plans.monthly_price',
      'plans.currency',
      'plans.icon_key',
      'plans.features'
    )
    .first();
}
/**
 * Lists all tenants in the system (primarily for Superadmins).
 */
export async function listAllTenants() {
  return db('tenants').select('*').orderBy('created_at', 'desc');
}

/**
 * Updates a tenant's information.
 */
export async function updateTenant(id: number, data: Partial<CreateTenantData>) {
  return db('tenants').where({ id }).update({
    ...data,
    updated_at: db.fn.now()
  }).returning('*');
}

/**
 * Permanently removes a tenant and all its associated users from the system.
 */
export async function deleteTenant(id: number) {
  return db.transaction(async (trx) => {
    // 1. Delete all users associated with this tenant
    await trx('users').where({ tenant_id: id }).del();

    // 2. Delete all meetings (cascades to participants, recordings, etc.)
    await trx('meetings').where({ tenant_id: id }).del();

    // 3. Delete messaging data
    await trx('channels').where({ tenant_id: id }).del();
    await trx('direct_messages').where({ tenant_id: id }).del();

    // 4. Delete notifications and policies
    await trx('notifications').where({ tenant_id: id }).del();
    await trx('data_retention_policies').where({ tenant_id: id }).del();
    
    // 5. Finally, delete the tenant itself
    return trx('tenants').where({ id }).del();
  });
}
