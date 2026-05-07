import * as retentionRepo from '../repositories/retention.repository.js';

/**
 * Gets all global (platform-wide) retention policies.
 */
export async function getGlobalPolicies() {
  return retentionRepo.getPolicies(0);
}

/**
 * Updates a platform-wide retention policy.
 */
export async function updateGlobalPolicy(entityType: string, days: number, isActive: boolean = true) {
  return retentionRepo.upsertPolicy({
    tenant_id: 0,
    entity_type: entityType,
    retention_days: days,
    is_active: isActive
  });
}

/**
 * Runs the purge process for all active global policies.
 * This should be called by a background worker/cron.
 */
export async function runPurgeCycle() {
  console.log('[Retention] Starting purge cycle...');
  const policies = await getGlobalPolicies();
  const results: any = {};

  for (const policy of policies) {
    if (!policy.is_active) continue;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - policy.retention_days);

    try {
      const deletedCount = await retentionRepo.purgeData(policy.entity_type, cutoffDate);
      results[policy.entity_type] = deletedCount;
      console.log(`[Retention] Purged ${deletedCount} records from ${policy.entity_type} (older than ${policy.retention_days} days)`);
    } catch (err: any) {
      console.error(`[Retention] Error purging ${policy.entity_type}:`, err.message);
      results[policy.entity_type] = { error: err.message };
    }
  }

  return results;
}
