import { Router } from 'express';
import {
  getJobs,
  getJobById,
  createJob,
  updateJob,
  deleteJob,
} from '../controllers/jobController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Public / Authenticated read routes
router.get('/', asyncHandler(getJobs));
router.get('/:id', asyncHandler(getJobById));

// Admin-only mutation routes
router.post('/', authenticate, requireAdmin, asyncHandler(createJob));
router.patch('/:id', authenticate, requireAdmin, asyncHandler(updateJob));
router.delete('/:id', authenticate, requireAdmin, asyncHandler(deleteJob));

export default router;
