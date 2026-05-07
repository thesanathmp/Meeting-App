import db from '../core/database.js';

/**
 * Retrieves platform-wide statistics for the Super Admin.
 */
export async function getGlobalStats() {
  const tenantsCount = await db('tenants').count('id as count').first();
  const activeMeetingsCount = await db('meetings')
    .where('status', 'live')
    .count('id as count')
    .first();
  const totalUsersCount = await db('users').count('id as count').first();
  const totalMeetingsCount = await db('meetings').count('id as count').first();

  return {
    total_tenants: parseInt(tenantsCount?.count as string || '0'),
    active_meetings: parseInt(activeMeetingsCount?.count as string || '0'),
    total_users: parseInt(totalUsersCount?.count as string || '0'),
    total_meetings: parseInt(totalMeetingsCount?.count as string || '0')
  };
}

/**
 * Retrieves the most recent system-wide activities (Audit Logs).
 */
export async function getRecentActivities(limit = 10) {
  return db('audit_logs')
    .select(
      'audit_logs.id',
      'audit_logs.action as action_type',
      'audit_logs.created_at',
      'users.name as user_name',
      'tenants.name as tenant_name'
    )
    .leftJoin('users', 'audit_logs.actor_id', 'users.id')
    .leftJoin('tenants', 'users.tenant_id', 'tenants.id')
    .orderBy('audit_logs.created_at', 'desc')
    .limit(limit);
}

/**
 * Retrieves audit logs specific to a tenant with pagination.
 */
export async function getTenantAuditLogs(tenantId: number, page: number = 1, limit: number = 10) {
  const offset = (page - 1) * limit;

  // Combine audit logs and other relevant events
  const logsQuery = db('audit_logs')
    .select(
      'audit_logs.id',
      'audit_logs.action as action_type',
      db.raw("audit_logs.metadata->>'description' as description"),
      'audit_logs.created_at',
      'audit_logs.metadata',
      'users.name as user_name',
      'meetings.title as meeting_title'
    )
    .leftJoin('meetings', 'audit_logs.meeting_id', 'meetings.id')
    .leftJoin('users', 'audit_logs.actor_id', 'users.id')
    .where(function() {
      this.where('meetings.tenant_id', tenantId)
          .orWhere('users.tenant_id', tenantId);
    })
    .orderBy('audit_logs.created_at', 'desc')
    .limit(limit)
    .offset(offset);

  const countQuery = db('audit_logs')
    .leftJoin('meetings', 'audit_logs.meeting_id', 'meetings.id')
    .leftJoin('users', 'audit_logs.actor_id', 'users.id')
    .where(function() {
      this.where('meetings.tenant_id', tenantId)
          .orWhere('users.tenant_id', tenantId);
    })
    .count('audit_logs.id as total')
    .first();

  const [logs, countData] = await Promise.all([logsQuery, countQuery]);

  return {
    logs,
    total: parseInt(countData?.total as string) || 0
  };
}

/**
 * Retrieves monthly tenant registration growth for the last 6 months.
 */
export async function getTenantGrowth() {
  const result = await db('tenants')
    .select(db.raw("to_char(created_at, 'Mon YYYY') as month"))
    .count('id as count')
    .where('created_at', '>=', db.raw("now() - interval '6 months'"))
    .groupByRaw("to_char(created_at, 'Mon YYYY'), date_trunc('month', created_at)")
    .orderByRaw("date_trunc('month', created_at) ASC");

  return result.map((r: any) => ({
    month: r.month,
    count: parseInt(r.count as string || '0')
  }));
}
