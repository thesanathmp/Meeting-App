import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller.js';
import { authenticate, superadminOnly } from '../middlewares/auth.middleware.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Analytics
 *     description: Platform-wide telemetry and performance metrics for Super-Administrators.
 */

/**
 * @openapi
 * /analytics/dashboard-stats:
 *   get:
 *     summary: Retrieve aggregate platform-wide statistics
 *     description: Fetches real-time counts for total tenants, active users, live meetings, and system health. Restricted to Super-Admins.
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Global analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/AnalyticsStats'
 */
router.get('/dashboard-stats', authenticate, superadminOnly, analyticsController.getDashboardStats);

/**
 * @openapi
 * /analytics/tenant-logs:
 *   get:
 *     summary: Retrieve organization-specific audit logs
 *     description: Fetches a history of meeting actions and administrative events for the current tenant. Restricted to Tenant-Admins.
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Tenant logs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         logs:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id: { type: string, format: uuid }
 *                               action_type: { type: string }
 *                               description: { type: string }
 *                               created_at: { type: string, format: date-time }
 *                               user_name: { type: string }
 *                               meeting_title: { type: string }
 *                               metadata: { type: object }
 *                         total:
 *                           type: integer
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 */
router.get('/tenant-logs', authenticate, analyticsController.getTenantLogs);

export default router;
