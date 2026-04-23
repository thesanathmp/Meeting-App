import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as annotationController from '../controllers/annotation.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Annotations
 *     description: Real-time meeting annotations and whiteboard data management.
 */

router.use(authenticate);

/**
 * @openapi
 * /annotations/meeting/{meetingId}:
 *   get:
 *     summary: Retrieve all annotations for a specific meeting
 *     tags: [Annotations]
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
 *         description: List of annotations retrieved successfully
 */
router.get('/meeting/:meetingId', annotationController.listAnnotations);

/**
 * @openapi
 * /annotations:
 *   post:
 *     summary: Persist a new meeting annotation
 *     tags: [Annotations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - meetingId
 *               - payload
 *             properties:
 *               meetingId:
 *                 type: string
 *               payload:
 *                 type: object
 *                 description: The drawing/text payload of the annotation.
 *     responses:
 *       201:
 *         description: Annotation saved successfully
 */
router.post('/', annotationController.createAnnotation);

/**
 * @openapi
 * /annotations/{id}:
 *   delete:
 *     summary: Remove an annotation from the database
 *     tags: [Annotations]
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
 *         description: Annotation deleted successfully
 */
router.delete('/:id', annotationController.deleteAnnotation);

export default router;
