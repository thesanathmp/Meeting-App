import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import * as tenantController from '../controllers/tenant.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Tenants
 *     description: Multi-tenant organizational management and platform scaling.
 */

/**
 * @openapi
 * /tenants/me:
 *   get:
 *     summary: Retrieve current user organization details
 *     description: Returns the organization profile, subscription plan, and operational limits for the authenticated user's tenant.
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organization details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data: { $ref: '#/components/schemas/Tenant' }
 */
router.get('/me', authenticate, authorize(['superadmin', 'tenant_admin']), tenantController.getMe);

/**
 * @openapi
 * /tenants/upgrade:
 *   post:
 *     summary: Change the organization's subscription plan
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [plan_id]
 *             properties:
 *               plan_id: { type: integer }
 *     responses:
 *       200:
 *         description: Plan upgraded successfully
 */
router.post('/upgrade', authenticate, authorize(['tenant_admin']), tenantController.upgradePlan);

// Management routes restricted to Superadmins
router.use(authenticate, authorize(['superadmin']));

/**
 * @openapi
 * /tenants:
 *   get:
 *     summary: List all registered organizations on the platform
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of tenants retrieved successfully
 */
router.get('/', tenantController.listTenants);

/**
 * @openapi
 * /tenants:
 *   post:
 *     summary: Onboard a new organization (Tenant)
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, slug]
 *             properties:
 *               name: { type: string }
 *               slug: { type: string, description: 'Unique domain/identifier for the tenant' }
 *               plan_id: { type: integer }
 *               region: { type: string, default: global }
 *     responses:
 *       201:
 *         description: Tenant created successfully
 */
router.post('/', tenantController.createTenant);

/**
 * @openapi
 * /tenants/{id}:
 *   get:
 *     summary: Retrieve configuration for a specific tenant
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Tenant data retrieved successfully
 */
router.get('/:id', tenantController.getTenant);

/**
 * @openapi
 * /tenants/{id}:
 *   patch:
 *     summary: Update tenant configuration or subscription link
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Tenant updated successfully
 */
router.patch('/:id', tenantController.updateTenant);

/**
 * @openapi
 * /tenants/{id}:
 *   delete:
 *     summary: Remove a tenant and associated data from the platform
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Tenant deleted successfully
 */
router.delete('/:id', tenantController.deleteTenant);

export default router;
