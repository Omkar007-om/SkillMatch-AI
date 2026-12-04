import { Response } from 'express';
import { Resume } from '../models/Resume';
import { SavedJob } from '../models/SavedJob';
import { Application } from '../models/Application';
import { Job } from '../models/Job';
import { AuthRequest } from '../middleware/auth';

export async function getDashboardSummary(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!._id;

  const [resumes, savedCount, applications, totalJobs] = await Promise.all([
    Resume.find({ ownerId: userId }).sort({ createdAt: -1 }),
    SavedJob.countDocuments({ userId }),
    Application.find({ userId }).populate('jobId').sort({ updatedAt: -1 }),
    Job.countDocuments({ isActive: true }),
  ]);

  const latestResume = resumes[0] || null;

  // Breakdown by application status
  const statusCounts: Record<string, number> = {
    Applied: 0,
    Interviewing: 0,
    Offer: 0,
    Rejected: 0,
    Withdrawn: 0,
  };

  for (const app of applications) {
    if (statusCounts[app.status] !== undefined) {
      statusCounts[app.status]++;
    }
  }

  res.json({
    user: {
      id: req.user!._id,
      name: req.user!.name,
      email: req.user!.email,
      role: req.user!.role,
    },
    metrics: {
      totalResumes: resumes.length,
      savedJobsCount: savedCount,
      totalApplications: applications.length,
      activeJobsInPlatform: totalJobs,
      applicationStatuses: statusCounts,
    },
    latestResume: latestResume
      ? {
          id: latestResume._id,
          fileName: latestResume.originalFileName,
          predictedCategory: latestResume.analysisSummary?.predictedCategory,
          modelConfidence: latestResume.analysisSummary?.modelConfidence,
          skillsCount: latestResume.analysisSummary?.detectedSkills?.length || 0,
          updatedAt: latestResume.updatedAt,
        }
      : null,
    recentApplications: applications.slice(0, 5),
  });
}
