import { Router } from 'express';
import {
  uploadResumeFile,
  getResumes,
  getResumeById,
  deleteResume,
  reanalyzeResume,
} from '../controllers/resumeController';
import { authenticate } from '../middleware/auth';
import { uploadResume } from '../middleware/upload';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.post('/upload', uploadResume.single('resume'), asyncHandler(uploadResumeFile));
router.get('/', asyncHandler(getResumes));
router.get('/:id', asyncHandler(getResumeById));
router.delete('/:id', asyncHandler(deleteResume));
router.post('/:id/analyze', asyncHandler(reanalyzeResume));

export default router;
