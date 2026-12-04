import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IJob extends Document {
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  category: string;
  experienceLevel: 'Entry' | 'Mid' | 'Senior' | 'Lead';
  employmentType: 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
  applicationUrl?: string;
  isActive: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJob>(
  {
    title: { type: String, required: true, trim: true, index: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, default: 'Remote', trim: true },
    isRemote: { type: Boolean, default: true },
    description: { type: String, required: true },
    requiredSkills: [{ type: String, required: true, trim: true }],
    preferredSkills: [{ type: String, trim: true }],
    category: { type: String, required: true, index: true, trim: true },
    experienceLevel: {
      type: String,
      enum: ['Entry', 'Mid', 'Senior', 'Lead'],
      default: 'Mid',
    },
    employmentType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Contract', 'Internship'],
      default: 'Full-time',
    },
    applicationUrl: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Job = mongoose.model<IJob>('Job', JobSchema);
