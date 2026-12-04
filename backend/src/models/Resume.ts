import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IResume extends Document {
  ownerId: Types.ObjectId;
  originalFileName: string;
  storagePath: string;
  fileSizeBytes: number;
  mimeType: string;
  extractedText: string;
  analysisSummary: {
    predictedCategory?: string;
    modelConfidence?: number;
    detectedSkills?: Array<{
      canonical: string;
      category: string;
      evidence: string;
    }>;
    warnings?: string[];
    lastAnalyzedAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ResumeSchema = new Schema<IResume>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalFileName: { type: String, required: true },
    storagePath: { type: String, required: true },
    fileSizeBytes: { type: Number, required: true },
    mimeType: { type: String, default: 'application/pdf' },
    extractedText: { type: String, default: '' },
    analysisSummary: {
      predictedCategory: { type: String },
      modelConfidence: { type: Number },
      detectedSkills: [
        {
          canonical: { type: String },
          category: { type: String },
          evidence: { type: String },
        },
      ],
      warnings: [{ type: String }],
      lastAnalyzedAt: { type: Date },
    },
  },
  { timestamps: true }
);

export const Resume = mongoose.model<IResume>('Resume', ResumeSchema);
