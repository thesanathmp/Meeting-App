import { Router } from 'express';
import * as retentionController from '../controllers/retention.controller.js';
import { authenticate, superadminOnly } from '../middlewares/auth.middleware.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Retention
 *     description: Platform-wide data lifecycle and archival policies. Managed by Super-Administrators.
 */

// All retention routes are protected and restricted to Super Admins only.
router.use(authenticate, superadminOnly);

/**
 * @openapi
 * /retention:
 *   get:
 *     summary: List all active data retention policies
 *     tags: [Retention]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Retention policies retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/RetentionPolicy'
 */
router.get('/', retentionController.getPolicies);

/**
 * @openapi
 * /retention:
 *   put:
 *     summary: Update global or tenant-specific retention settings
 *     tags: [Retention]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RetentionPolicy'
 *     responses:
 *       200:
 *         description: Policy updated successfully
 */
router.put('/', retentionController.updatePolicy);

/**
 * @openapi
 * /retention/purge:
 *   post:
 *     summary: Manually trigger a cleanup of expired data records
 *     description: Forces an immediate execution of the retention worker to purge records based on current policies.
 *     tags: [Retention]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Purge process initiated successfully
 */
router.post('/purge', retentionController.triggerManualPurge);

export default router;
