import type { Response, NextFunction } from 'express';
import * as searchService from '../services/search.service.js';
import type { AuthenticatedRequest } from '../shared/types/auth.types.js';

/**
 * Handles global search requests.
 */
export async function globalSearch(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const tenant_id = req.user!.tenant_id;
    const query = req.query.q as string;

    console.log(`[Search] Query: "${query}" for Tenant: ${tenant_id}`);

    const results = await searchService.performGlobalSearch(tenant_id, query, req.user!.id, req.user!.role);

    console.log(`[Search] Results found: Members(${results.members.length}), Meetings(${results.meetings.length}), Recordings(${results.recordings.length})`);

    res.status(200).json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
}
