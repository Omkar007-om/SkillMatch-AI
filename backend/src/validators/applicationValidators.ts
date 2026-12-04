import { z } from 'zod';

export const createApplicationSchema = z.object({
  jobId: z.string().min(1, 'Job ID is required'),
  status: z.enum(['Applied', 'Interviewing', 'Offer', 'Rejected', 'Withdrawn']).default('Applied'),
  notes: z.string().max(1000).default(''),
});

export const updateApplicationSchema = z.object({
  status: z.enum(['Applied', 'Interviewing', 'Offer', 'Rejected', 'Withdrawn']).optional(),
  notes: z.string().max(1000).optional(),
});
