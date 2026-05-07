import db from '../core/database.js';

export interface RetentionPolicy {
  id?: number;
  tenant_id: number;
  entity_type: string;
  retention_days: number;
  is_active: boolean;
}

/**
 * Retrieves all retention policies for a specific tenant (or tenant_id=0 for global).
 */
export async function getPolicies(tenantId: number = 0) {
  return db('data_retention_policies')
    .where({ tenant_id: tenantId })
    .select('*');
}

/**
 * Updates or creates a retention policy.
 */
export async function upsertPolicy(data: RetentionPolicy) {
  const existing = await db('data_retention_policies')
    .where({ tenant_id: data.tenant_id, entity_type: data.entity_type })
    .first();

  if (existing) {
    return db('data_retention_policies')
      .where({ id: existing.id })
      .update({
        retention_days: data.retention_days,
        is_active: data.is_active,
        updated_at: db.fn.now()
      })
      .returning('*');
  } else {
    return db('data_retention_policies')
      .insert({
        ...data,
        created_at: db.fn.now(),
        updated_at: db.fn.now()
      })
      .returning('*');
  }
}

/**
 * Executes cleanup for a specific entity type based on its retention policy.
 * This is a low-level query executor.
 */
export async function purgeData(entityType: string, olderThanDate: Date) {
  switch (entityType) {
    case 'audit_logs':
      return db('audit_logs').where('created_at', '<', olderThanDate).del();
    case 'notifications':
      return db('notifications').where('created_at', '<', olderThanDate).del();
    case 'messaging':
      return db('messages').where('created_at', '<', olderThanDate).del();
    // For recordings, we might need a more complex cleanup (delete from storage)
    // but for now, we just mark as deleted or delete metadata.
    case 'recordings':
      return db('recordings').where('created_at', '<', olderThanDate).del();
    default:
      throw new Error(`Unsupported entity type for purge: ${entityType}`);
  }
}
