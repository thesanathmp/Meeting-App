import { Router } from 'express';
import * as searchController from '../controllers/search.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

/**
 * @openapi
 * /search:
 *   get:
 *     summary: Global search across all tenant resources
 *     description: Performs a comprehensive search for meetings and recordings within the authenticated user's organization.
 *     tags: [Search]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string }
 *         description: Search query string (min 3 characters)
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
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
 *                         meetings:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/Meeting' }
 *                         recordings:
 *                           type: array
 *                           items: { $ref: '#/components/schemas/Recording' }
 */
router.get('/', authenticate, searchController.globalSearch);

export default router;
