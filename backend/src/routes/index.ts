import { Router } from 'express';
import authRoutes from './authRoutes';
import resumeRoutes from './resumeRoutes';
import jobRoutes from './jobRoutes';
import matchRoutes from './matchRoutes';
import savedJobRoutes from './savedJobRoutes';
import applicationRoutes from './applicationRoutes';
import dashboardRoutes from './dashboardRoutes';
import adminRoutes from './adminRoutes';

const apiRouter = Router();

apiRouter.use('/auth', authRoutes);
apiRouter.use('/resumes', resumeRoutes);
apiRouter.use('/jobs', jobRoutes);
apiRouter.use('/matches', matchRoutes);
apiRouter.use('/saved-jobs', savedJobRoutes);
apiRouter.use('/applications', applicationRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/admin', adminRoutes);

// Health check endpoint for Backend
apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'SkillMatch AI Backend API',
    timestamp: new Date().toISOString(),
  });
});

export default apiRouter;
