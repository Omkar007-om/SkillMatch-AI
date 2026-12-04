import { z } from 'zod';

export const createJobSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100),
  company: z.string().min(2, 'Company name is required').max(100),
  location: z.string().default('Remote'),
  isRemote: z.boolean().default(true),
  description: z.string().min(20, 'Description must be at least 20 characters'),
  requiredSkills: z.array(z.string()).min(1, 'At least one required skill is required'),
  preferredSkills: z.array(z.string()).default([]),
  category: z.string().min(2, 'Category is required'),
  experienceLevel: z.enum(['Entry', 'Mid', 'Senior', 'Lead']).default('Mid'),
  employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Internship']).default('Full-time'),
  applicationUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

export const updateJobSchema = createJobSchema.partial();
