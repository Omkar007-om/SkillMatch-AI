import { Router } from 'express';
import { matchJobsForResume, getMatchesByResumeId } from '../controllers/matchController';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.post('/', asyncHandler(matchJobsForResume));
router.get('/:resumeId', asyncHandler(getMatchesByResumeId));

export default router;
