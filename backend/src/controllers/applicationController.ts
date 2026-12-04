import { Response } from 'express';
import { Application } from '../models/Application';
import { Job } from '../models/Job';
import { AuthRequest } from '../middleware/auth';
import { createApplicationSchema, updateApplicationSchema } from '../validators/applicationValidators';

export async function getApplications(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!._id;

  const applications = await Application.find({ userId })
    .populate('jobId')
    .sort({ updatedAt: -1 });

  res.json({ applications });
}

export async function createApplication(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!._id;
  const data = createApplicationSchema.parse(req.body);

  const job = await Job.findById(data.jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  const existing = await Application.findOne({ userId, jobId: data.jobId });
  if (existing) {
    res.status(409).json({ error: 'You have already submitted an application tracking entry for this job.' });
    return;
  }

  const app = await Application.create({
    userId,
    jobId: data.jobId,
    status: data.status,
    notes: data.notes,
  });

  const populated = await app.populate('jobId');

  res.status(201).json({
    message: 'Application recorded successfully',
    application: populated,
  });
}

export async function updateApplication(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user!._id;
  const data = updateApplicationSchema.parse(req.body);

  const app = await Application.findById(id);
  if (!app) {
    res.status(404).json({ error: 'Application entry not found' });
    return;
  }

  if (app.userId.toString() !== userId.toString() && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied: You do not own this application record.' });
    return;
  }

  if (data.status) app.status = data.status;
  if (data.notes !== undefined) app.notes = data.notes;

  await app.save();
  const populated = await app.populate('jobId');

  res.json({
    message: 'Application status updated',
    application: populated,
  });
}

export async function deleteApplication(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user!._id;

  const app = await Application.findById(id);
  if (!app) {
    res.status(404).json({ error: 'Application entry not found' });
    return;
  }

  if (app.userId.toString() !== userId.toString() && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied: You do not own this application record.' });
    return;
  }

  await Application.findByIdAndDelete(id);

  res.json({ message: 'Application tracking record deleted' });
}
