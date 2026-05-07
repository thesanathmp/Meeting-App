import { Router } from 'express';
import * as searchController from '../controllers/search.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

/**
 * @route GET /api/v1/search
 * @desc Global search across all tenant resources
 * @access Private
 */
router.get('/', authenticate, searchController.globalSearch);

export default router;
