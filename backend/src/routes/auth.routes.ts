import { Router } from 'express';
import { registerUser, registerTenant, loginUser, getMe } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Auth
 *     description: Secure identity management and authentication services. Handles multi-tenant registration and JWT-based session control.
 */

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a standard user within an organization
 *     description: Creates a new user profile associated with a specific tenant identity. Requires an existing tenant_id.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *               - tenant_id
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Primary email used for login. Must be unique across the platform.
 *               password:
 *                 type: string
 *                 description: Secure password for the account.
 *               name:
 *                 type: string
 *                 description: Full display name of the user.
 *               tenant_id:
 *                 type: integer
 *                 description: The unique ID of the organization this user belongs to.
 *               role:
 *                 type: string
 *                 enum: [member, host, tenant_admin]
 *                 default: member
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         description: Validation error or Email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/register', registerUser);

/**
 * @openapi
 * /auth/register-tenant:
 *   post:
 *     summary: Initialize a new multi-tenant organization (Tenant Registration)
 *     description: A high-level operation that atomically creates a new Tenant organization and its primary Administrator, and assigns the initial subscription plan.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - company_name
 *               - domain_name
 *               - admin_name
 *               - password
 *             properties:
 *               company_name:
 *                 type: string
 *                 description: The legal or display name of the company.
 *               domain_name:
 *                 type: string
 *                 description: Unique slug or sub-domain.
 *               admin_name:
 *                 type: string
 *                 description: Full name of the primary administrator.
 *               password:
 *                 type: string
 *                 description: Secure password for the admin account.
 *               plan_name:
 *                 type: string
 *                 default: free
 *                 description: The subscription tier to initialize the tenant with.
 *     responses:
 *       201:
 *         description: Tenant and Administrator created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TenantAuthResponse'
 *       400:
 *         description: Validation error or Domain taken
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/register-tenant', registerTenant);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Authenticate and establish a secure session
 *     description: Validates user credentials and returns a JSON Web Token (JWT) combined with a summarized user profile.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         description: Invalid email or password
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/login', loginUser);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Retrieve current authenticated session profile
 *     description: Returns the profile data associated with the provided Bearer token. Useful for validating session persistence and cross-referencing tenant context.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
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
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/me', authenticate, getMe);

import { forgotPassword, resetPassword } from '../controllers/auth.controller.js';

/**
 * @openapi
 * /auth/forgot-password:
 *   post:
 *     summary: Initiate password recovery process
 *     description: Sends a password reset link to the provided email address if it exists in the system.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Reset email sent successfully
 */
router.post('/forgot-password', forgotPassword);

/**
 * @openapi
 * /auth/reset-password:
 *   post:
 *     summary: Reset user password using a valid token
 *     description: Finalizes the password recovery process by updating the password.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, newPassword]
 *             properties:
 *               token: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200:
 *         description: Password reset successfully
 */
router.post('/reset-password', resetPassword);

export default router;