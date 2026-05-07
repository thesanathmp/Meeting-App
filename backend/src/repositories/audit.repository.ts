import db from '../core/database.js';

/**
 * Records a system-wide or tenant-specific event for audit purposes.
 */
export async function logAction(data: {
  actor_id?: number;
  action: string;
  meeting_id?: string;
  metadata?: any;
}) {
  return db('audit_logs').insert({
    actor_id: data.actor_id,
    action: data.action,
    meeting_id: data.meeting_id,
    metadata: data.metadata || {}
  });
}

/**
 * Common action types for auditing.
 */
export const AuditActions = {
  TENANT_CREATED: 'TENANT_CREATED',
  TENANT_DELETED: 'TENANT_DELETED',
  TENANT_UPDATED: 'TENANT_UPDATED',
  PLAN_CREATED: 'PLAN_CREATED',
  USER_LOGIN: 'USER_LOGIN',
  SYSTEM_PURGE: 'SYSTEM_PURGE',
  SECURITY_ALERT: 'SECURITY_ALERT'
};
