import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as breakoutController from '../controllers/breakout.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: BreakoutRooms
 *     description: Sub-room management for active meetings
 */

router.use(authenticate);

/**
 * @openapi
 * /breakout/random-split:
 *   post:
 *     summary: Automatically split participants into rooms
 *     tags: [BreakoutRooms]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - meeting_id
 *               - room_count
 *             properties:
 *               meeting_id:
 *                 type: string
 *               room_count:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Participants split into rooms successfully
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
 *                         rooms:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/BreakoutRoom'
 *                         assignments:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               user_id: { type: integer }
 *                               name: { type: string }
 *                               room_id: { type: string }
 *                               room_title: { type: string }
 */
router.post('/random-split', breakoutController.randomSplit);

/**
 * @openapi
 * /breakout/assign:
 *   post:
 *     summary: Manually assign or move a participant to a room
 *     tags: [BreakoutRooms]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - meeting_id
 *               - user_id
 *             properties:
 *               meeting_id:
 *                 type: string
 *               user_id:
 *                 type: integer
 *               room_id:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       200:
 *         description: User assigned/moved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/assign', breakoutController.manualAssign);

/**
 * @openapi
 * /breakout/assign-lead:
 *   post:
 *     summary: Assign a co-host to a specific breakout room
 *     tags: [BreakoutRooms]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - meeting_id
 *               - user_id
 *               - room_id
 *             properties:
 *               meeting_id:
 *                 type: string
 *               user_id:
 *                 type: integer
 *               room_id:
 *                 type: string
 *     responses:
 *       200:
 *         description: Co-host assigned to room lead successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/assign-lead', breakoutController.assignRoomLead);

/**
 * @openapi
 * /breakout/state/{meeting_id}:
 *   get:
 *     summary: Get the current distribution of participants across rooms
 *     tags: [BreakoutRooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: meeting_id
 *         required: true
 *         schema:
 *           type: string
 *         description: The parent meeting UUID
 *     responses:
 *       200:
 *         description: Current breakout state retrieved successfully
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
 *                         allOf:
 *                           - $ref: '#/components/schemas/BreakoutRoom'
 *                           - type: object
 *                             properties:
 *                               members:
 *                                 type: array
 *                                 items:
 *                                   $ref: '#/components/schemas/Participant'
 */
router.get('/state/:meeting_id', breakoutController.getBreakoutState);

/**
 * @openapi
 * /breakout/close-rooms:
 *   post:
 *     summary: Terminate all active breakout rooms for a meeting
 *     description: Ends all breakout sessions, returns every participant to the main meeting room, and logs the closure.
 *     tags: [BreakoutRooms]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - meeting_id
 *             properties:
 *               meeting_id:
 *                 type: string
 *     responses:
 *       200:
 *         description: Breakout rooms closed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/close-rooms', breakoutController.closeBreakoutRooms);

export default router;
