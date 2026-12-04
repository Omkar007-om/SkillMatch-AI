import { Response } from 'express';
import { User } from '../models/User';
import { Job } from '../models/Job';
import { Resume } from '../models/Resume';
import { Application } from '../models/Application';
import { AuthRequest } from '../middleware/auth';

export async function getAdminAnalytics(req: AuthRequest, res: Response): Promise<void> {
  const [
    totalUsers,
    totalResumes,
    totalJobs,
    activeJobs,
    totalApplications,
    categoryBreakdown,
    statusBreakdown,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Resume.countDocuments(),
    Job.countDocuments(),
    Job.countDocuments({ isActive: true }),
    Application.countDocuments(),
    Job.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  res.json({
    platformSummary: {
      totalUsers,
      totalResumes,
      totalJobs,
      activeJobs,
      inactiveJobs: totalJobs - activeJobs,
      totalApplications,
    },
    jobsByCategory: categoryBreakdown.map((item) => ({
      category: item._id,
      count: item.count,
    })),
    applicationsByStatus: statusBreakdown.map((item) => ({
      status: item._id,
      count: item.count,
    })),
    privacyNotice: 'Aggregated analytics only. Candidate PII and individual resume contents are strictly withheld from administrative reporting.',
  });
}
