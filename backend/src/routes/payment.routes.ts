import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/role.middleware.js';
import * as paymentController from '../controllers/payment.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Payments
 *     description: Razorpay billing integration and subscriptions.
 */

/**
 * @openapi
 * /payments/create-order:
 *   post:
 *     summary: Create a new Razorpay payment order for plan upgrade
 *     tags: [Payments]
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
 *         description: Order created successfully
 */
router.post('/create-order', authenticate, authorize(['tenant_admin']), paymentController.createOrder);

/**
 * @openapi
 * /payments/verify-payment:
 *   post:
 *     summary: Verify Razorpay signature and upgrade tenant subscription
 *     tags: [Payments]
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
 *               razorpay_payment_id: { type: string }
 *               razorpay_order_id: { type: string }
 *               razorpay_signature: { type: string }
 *     responses:
 *       200:
 *         description: Payment verified and plan upgraded successfully
 */
router.post('/verify-payment', authenticate, authorize(['tenant_admin']), paymentController.verifyPayment);

export default router;
