import { Router } from 'express';
import { getAdminAnalytics } from '../controllers/adminController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/analytics', asyncHandler(getAdminAnalytics));

export default router;
