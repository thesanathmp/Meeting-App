import { Router } from 'express';
import { createPlan, listPlans } from '../controllers/plan.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Plans
 *     description: Global subscription tiers and resource limit definitions. Manages the core feature-set available to different organizations.
 */

/**
 * @openapi
 * /plans:
 *   post:
 *     summary: Define a new subscription tier for the platform
 *     description: Specifically reserved for Super-Administrators. Defines resource constraints like max participants, concurrent meetings, and feature availability (Screen Share, Recording, etc.). Requires name and display_name at minimum.
 *     tags: [Plans]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Plan'
 *     responses:
 *       201:
 *         description: New plan tier broadcasted and saved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Plan'
 */
router.post('/', authenticate, authorize(['superadmin']), createPlan);

/**
 * @openapi
 * /plans:
 *   get:
 *     summary: Enumerate all available subscription tiers
 *     description: Returns a complete list of current marketplace plans and their associated feature limits. Used primarily during tenant registration and upselling.
 *     tags: [Plans]
 *     responses:
 *       200:
 *         description: List of available subscription tiers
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
 *                         $ref: '#/components/schemas/Plan'
 */
router.get('/', listPlans);

export default router;
