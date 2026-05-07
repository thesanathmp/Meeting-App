import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as recordingController from '../controllers/recording.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Recordings
 *     description: Management of recorded meeting sessions and their storage metadata.
 */

router.use(authenticate);

/**
 * @openapi
 * /recordings:
 *   get:
 *     summary: List all recordings for the current tenant
 *     tags: [Recordings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of recordings retrieved successfully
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
 *                         recordings:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Recording'
 *                         total:
 *                           type: integer
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 */
router.get('/', recordingController.listRecords);

/**
 * @openapi
 * /recordings/{id}:
 *   get:
 *     summary: Retrieve detailed metadata for a specific recording
 *     tags: [Recordings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recording data retrieved successfully
 *       404:
 *         description: Recording not found
 */
router.get('/:id', recordingController.getRecord);

/**
 * @openapi
 * /recordings/{id}:
 *   delete:
 *     summary: Permanently delete a recording record
 *     tags: [Recordings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recording deleted successfully
 *       404:
 *         description: Recording not found
 */
router.delete('/:id', recordingController.deleteRecord);

export default router;
