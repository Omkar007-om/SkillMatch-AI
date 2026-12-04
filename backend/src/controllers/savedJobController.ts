import { Response } from 'express';
import { SavedJob } from '../models/SavedJob';
import { Job } from '../models/Job';
import { AuthRequest } from '../middleware/auth';

export async function getSavedJobs(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!._id;

  const savedJobs = await SavedJob.find({ userId })
    .populate('jobId')
    .sort({ createdAt: -1 });

  res.json({ savedJobs });
}

export async function saveJob(req: AuthRequest, res: Response): Promise<void> {
  const { jobId } = req.params;
  const userId = req.user!._id;

  const jobExists = await Job.findById(jobId);
  if (!jobExists) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  try {
    const saved = await SavedJob.findOneAndUpdate(
      { userId, jobId },
      { userId, jobId },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json({ message: 'Job saved successfully', savedJob: saved });
  } catch (error: any) {
    if (error.code === 11000) {
      res.json({ message: 'Job already saved' });
      return;
    }
    throw error;
  }
}

export async function unsaveJob(req: AuthRequest, res: Response): Promise<void> {
  const { jobId } = req.params;
  const userId = req.user!._id;

  await SavedJob.findOneAndDelete({ userId, jobId });
  res.json({ message: 'Job removed from saved list' });
}
