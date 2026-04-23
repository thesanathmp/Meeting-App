import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as messagingController from '../controllers/messaging.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Messaging
 *     description: Unified messaging system for channels and direct communication.
 */

router.use(authenticate);

/**
 * --- Channels ---
 */

/**
 * @openapi
 * /messaging/channels:
 *   get:
 *     summary: List all active channels for the current tenant
 *     tags: [Messaging]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of channels retrieved successfully
 */
router.get('/channels', messagingController.listChannels);

/**
 * @openapi
 * /messaging/channels:
 *   post:
 *     summary: Create a new communication channel (public or private)
 *     tags: [Messaging]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               type: { type: string, enum: [tenant_wide, context, private] }
 *     responses:
 *       201:
 *         description: Channel created successfully
 */
router.post('/channels', messagingController.createChannel);
router.get('/meeting/:meetingId', messagingController.getMeetingChannel);

/**
 * --- Messages ---
 */

/**
 * @openapi
 * /messaging/channels/{channel_id}/messages:
 *   get:
 *     summary: Retrieve message history for a specific channel
 *     tags: [Messaging]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: channel_id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: Message list retrieved successfully
 */
router.get('/channels/:channel_id/messages', messagingController.listChannelMessages);

/**
 * @openapi
 * /messaging/messages:
 *   post:
 *     summary: Send a new message to a channel
 *     tags: [Messaging]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [channel_id, content]
 *             properties:
 *               channel_id: { type: string }
 *               content: { type: string }
 *               type: { type: string, default: text }
 *               parent_id: { type: string }
 *               metadata: { type: object }
 *     responses:
 *       201:
 *         description: Message sent successfully
 */
router.post('/messages', messagingController.sendMessage);

export default router;
