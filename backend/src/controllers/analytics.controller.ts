import type { Response, NextFunction } from 'express';
import * as analyticsRepo from '../repositories/analytics.repository.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';

/**
 * Handles the retrieval of global platform metrics for the Super Admin.
 */
export async function getDashboardStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const stats = await analyticsRepo.getGlobalStats();
    const activities = await analyticsRepo.getRecentActivities(5);
    const growth = await analyticsRepo.getTenantGrowth();

    res.status(200).json({
      success: true,
      data: {
        stats,
        activities,
        growth
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles the retrieval of organization-specific audit logs for the Tenant Admin.
 */
export async function getTenantLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (req.user?.role !== 'tenant_admin') {
      return res.status(403).json({ success: false, message: 'Administrative access required.' });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await analyticsRepo.getTenantAuditLogs(req.user.tenant_id, page, limit);

    res.status(200).json({
      success: true,
      data: {
        logs: result.logs,
        total: result.total,
        page,
        limit
      }
    });
  } catch (error) {
    next(error);
  }
}
