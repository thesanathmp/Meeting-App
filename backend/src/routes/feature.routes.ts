import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as featureController from '../controllers/feature.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: MeetingFeatures
 *     description: Per-meeting feature flag management (Recording, Messaging, etc.)
 */

router.use(authenticate);

/**
 * @openapi
 * /features/meeting/{meetingId}:
 *   get:
 *     summary: Retrieve the current state of all features for a meeting
 *     tags: [MeetingFeatures]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: meetingId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of features retrieved successfully
 */
router.get('/meeting/:meetingId', featureController.listMeetingFeatures);

/**
 * @openapi
 * /features/meeting/{meetingId}/{featureKey}:
 *   patch:
 *     summary: Enable or disable a specific feature for a meeting
 *     tags: [MeetingFeatures]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: meetingId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: featureKey
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isEnabled
 *             properties:
 *               isEnabled:
 *                 type: boolean
 *               settings:
 *                 type: object
 *     responses:
 *       200:
 *         description: Feature state updated successfully
 */
router.patch('/meeting/:meetingId/:featureKey', featureController.toggleFeature);

export default router;
