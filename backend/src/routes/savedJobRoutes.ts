import { Router } from 'express';
import { getSavedJobs, saveJob, unsaveJob } from '../controllers/savedJobController';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(getSavedJobs));
router.post('/:jobId', asyncHandler(saveJob));
router.delete('/:jobId', asyncHandler(unsaveJob));

export default router;
