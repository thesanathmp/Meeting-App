import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import * as userController from '../controllers/user.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Users
 *     description: Administrative member management for organizations. Requires elevated privileges (tenant_admin or superadmin).
 */

router.use(authenticate);
router.use(authorize(['tenant_admin', 'superadmin']));

/**
 * @openapi
 * /users:
 *   get:
 *     summary: Retrieve a directory of all organization members
 *     description: Returns a paginated list of all users within the caller's tenant organization. Supports filtering by role or activity status.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of organization members retrieved successfully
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
 *                         $ref: '#/components/schemas/User'
 */
router.get('/', userController.listMembers);

/**
 * @openapi
 * /users:
 *   post:
 *     summary: Provisions a new member account for the organization
 *     description: Creates a new user profile with a generated email prefix. The full email will be automatically derived from the organization's domain.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email_username
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *               email_username:
 *                 type: string
 *                 description: The handle prefix (e.g., 'johnathan' for 'johnathan@company.com').
 *               password:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [member, host, tenant_admin]
 *                 default: member
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/User'
 *       400:
 *         description: Validation error
 */
router.post('/', userController.createMember);

/**
 * @openapi
 * /users/{id}:
 *   put:
 *     summary: Update an existing member's profile or organizational metadata
 *     description: Modifies details for a specific user. Partial updates are supported. Access is strictly scoped to the caller's tenant.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The internal database ID of the user.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [member, host, tenant_admin]
 *               password:
 *                 type: string
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: User updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/User'
 *       404:
 *         description: User not found
 */
router.put('/:id', userController.updateMember);

/**
 * @openapi
 * /users/{id}:
 *   delete:
 *     summary: Revoke access and permanently remove a member
 *     description: Deletes the user profile and terminates all active sessions. This action is constrained by tenant-scoped authorization.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: The internal database ID of the user.
 *     responses:
 *       200:
 *         description: User deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: User not found
 */
router.delete('/:id', userController.deleteMember);

export default router;
