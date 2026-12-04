import { Request, Response } from 'express';
import { Job } from '../models/Job';
import { createJobSchema, updateJobSchema } from '../validators/jobValidators';
import { AuthRequest } from '../middleware/auth';

export async function getJobs(req: Request, res: Response): Promise<void> {
  const {
    page = '1',
    limit = '10',
    search,
    category,
    experienceLevel,
    isRemote,
  } = req.query;

  const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit as string, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const query: any = { isActive: true };

  if (category) {
    query.category = { $regex: new RegExp(`^${category}$`, 'i') };
  }

  if (experienceLevel) {
    query.experienceLevel = experienceLevel;
  }

  if (isRemote !== undefined) {
    query.isRemote = isRemote === 'true';
  }

  if (search) {
    const searchRegex = new RegExp(search as string, 'i');
    query.$or = [
      { title: searchRegex },
      { company: searchRegex },
      { description: searchRegex },
      { requiredSkills: searchRegex },
    ];
  }

  const [jobs, total] = await Promise.all([
    Job.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Job.countDocuments(query),
  ]);

  res.json({
    jobs,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
}

export async function getJobById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const job = await Job.findById(id);

  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  res.json({ job });
}

export async function createJob(req: AuthRequest, res: Response): Promise<void> {
  const data = createJobSchema.parse(req.body);

  const job = await Job.create({
    ...data,
    createdBy: req.user!._id,
  });

  res.status(201).json({
    message: 'Job listing created successfully',
    job,
  });
}

export async function updateJob(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const data = updateJobSchema.parse(req.body);

  const job = await Job.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  res.json({
    message: 'Job updated successfully',
    job,
  });
}

export async function deleteJob(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;

  const job = await Job.findByIdAndDelete(id);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  res.json({ message: 'Job listing deleted successfully' });
}
