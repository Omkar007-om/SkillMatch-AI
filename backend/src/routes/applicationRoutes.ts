import { Router } from 'express';
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
} from '../controllers/applicationController';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(getApplications));
router.post('/', asyncHandler(createApplication));
router.patch('/:id', asyncHandler(updateApplication));
router.delete('/:id', asyncHandler(deleteApplication));

export default router;
