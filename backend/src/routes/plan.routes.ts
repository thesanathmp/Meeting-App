import { Router } from 'express';
import { createPlan, listPlans, updatePlan, deletePlan } from '../controllers/plan.controller.js';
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

/**
 * @openapi
 * /plans/{id}:
 *   patch:
 *     summary: Update an existing subscription plan
 *     description: Modifies features, limits, or branding for a specific plan tier. Changes affect all organizations currently subscribed to this tier. Reserved for Superadmins.
 *     tags: [Plans]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The plan ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Plan'
 *     responses:
 *       200:
 *         description: Plan updated successfully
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
router.patch('/:id', authenticate, authorize(['superadmin']), updatePlan);

/**
 * @openapi
 * /plans/{id}:
 *   delete:
 *     summary: Permanently remove a subscription tier
 *     description: Deletes a plan tier from the platform. Use with caution as this may impact organizations currently associated with this plan. Reserved for Superadmins.
 *     tags: [Plans]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The plan ID to delete
 *     responses:
 *       200:
 *         description: Plan deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.delete('/:id', authenticate, authorize(['superadmin']), deletePlan);

export default router;
