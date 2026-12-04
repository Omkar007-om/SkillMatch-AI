import { Response } from 'express';
import fs from 'fs';
import path from 'path';
import { Resume } from '../models/Resume';
import { Job } from '../models/Job';
import { AuthRequest } from '../middleware/auth';
import { mlClient } from '../services/mlClient';

export async function uploadResumeFile(req: AuthRequest, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: 'No PDF resume file was uploaded.' });
    return;
  }

  const userId = req.user!._id;
  const filePath = req.file.path;

  // Retrieve active jobs to provide real-time matching during upload
  const activeJobs = await Job.find({ isActive: true }).limit(50).lean();

  let analysis: any = null;
  try {
    analysis = await mlClient.analyzeResume(filePath, undefined, activeJobs);
  } catch (err: any) {
    console.warn(`[Resume Analysis Warning] ML service call failed: ${err.message}. Saving resume without full analysis.`);
  }

  const resume = await Resume.create({
    ownerId: userId,
    originalFileName: req.file.originalname,
    storagePath: filePath,
    fileSizeBytes: req.file.size,
    mimeType: req.file.mimetype,
    extractedText: analysis?.extracted_text_excerpt || '',
    analysisSummary: {
      predictedCategory: analysis?.predicted_category,
      modelConfidence: analysis?.model_confidence,
      detectedSkills: analysis?.detected_skills?.map((s: any) => ({
        canonical: s.canonical,
        category: s.category,
        evidence: s.evidence,
      })),
      warnings: analysis?.warnings || [],
      lastAnalyzedAt: new Date(),
    },
  });

  res.status(201).json({
    message: 'Resume uploaded and analyzed successfully',
    resume,
    analysis,
  });
}

export async function getResumes(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user!._id;
  const resumes = await Resume.find({ ownerId: userId }).sort({ createdAt: -1 });
  res.json({ resumes });
}

export async function getResumeById(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user!._id;

  const resume = await Resume.findById(id);
  if (!resume) {
    res.status(404).json({ error: 'Resume not found' });
    return;
  }

  // Strict ownership check
  if (resume.ownerId.toString() !== userId.toString() && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied: You do not own this resume.' });
    return;
  }

  res.json({ resume });
}

export async function deleteResume(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user!._id;

  const resume = await Resume.findById(id);
  if (!resume) {
    res.status(404).json({ error: 'Resume not found' });
    return;
  }

  // Strict ownership check
  if (resume.ownerId.toString() !== userId.toString() && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied: You do not own this resume.' });
    return;
  }

  // Secure deletion: remove file from disk to prevent sensitive resume data retention
  try {
    if (fs.existsSync(resume.storagePath)) {
      fs.unlinkSync(resume.storagePath);
    }
  } catch (err: any) {
    console.warn(`[File Deletion Notice] Could not remove file at ${resume.storagePath}: ${err.message}`);
  }

  await Resume.findByIdAndDelete(id);

  res.json({ message: 'Resume and associated file deleted successfully' });
}

export async function reanalyzeResume(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const userId = req.user!._id;

  const resume = await Resume.findById(id);
  if (!resume) {
    res.status(404).json({ error: 'Resume not found' });
    return;
  }

  if (resume.ownerId.toString() !== userId.toString() && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied: You do not own this resume.' });
    return;
  }

  const activeJobs = await Job.find({ isActive: true }).limit(50).lean();

  const analysis = await mlClient.analyzeResume(
    fs.existsSync(resume.storagePath) ? resume.storagePath : undefined,
    resume.extractedText,
    activeJobs
  );

  resume.analysisSummary = {
    predictedCategory: analysis.predicted_category,
    modelConfidence: analysis.model_confidence,
    detectedSkills: analysis.detected_skills?.map((s: any) => ({
      canonical: s.canonical,
      category: s.category,
      evidence: s.evidence,
    })),
    warnings: analysis.warnings || [],
    lastAnalyzedAt: new Date(),
  };

  await resume.save();

  res.json({
    message: 'Resume re-analyzed successfully',
    resume,
    analysis,
  });
}
