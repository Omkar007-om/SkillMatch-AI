import { Response } from 'express';
import { Resume } from '../models/Resume';
import { Job } from '../models/Job';
import { AuthRequest } from '../middleware/auth';
import { mlClient } from '../services/mlClient';

export async function matchJobsForResume(req: AuthRequest, res: Response): Promise<void> {
  const { resumeId, resumeText, topK = 10, semanticWeight = 0.6, skillWeight = 0.4 } = req.body;
  const userId = req.user!._id;

  let textToMatch = resumeText;
  let skillsToMatch: string[] = [];

  if (resumeId) {
    const resume = await Resume.findById(resumeId);
    if (!resume) {
      res.status(404).json({ error: 'Resume not found' });
      return;
    }
    if (resume.ownerId.toString() !== userId.toString() && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Access denied: You do not own this resume.' });
      return;
    }
    textToMatch = resume.extractedText || '';
    skillsToMatch = resume.analysisSummary?.detectedSkills?.map((s) => s.canonical) || [];
  }

  if (!textToMatch || textToMatch.trim().length < 10) {
    res.status(400).json({ error: 'Valid resume text or an analyzed resumeId is required for matching.' });
    return;
  }

  const jobs = await Job.find({ isActive: true }).limit(50).lean();
  if (jobs.length === 0) {
    res.json({
      ranked_jobs: [],
      total_evaluated: 0,
      message: 'No active job postings currently available for matching.',
    });
    return;
  }

  const matchResult = await mlClient.matchJobs(
    textToMatch,
    skillsToMatch,
    jobs.map((j) => ({
      id: j._id.toString(),
      title: j.title,
      company: j.company,
      location: j.location,
      description: j.description,
      required_skills: j.requiredSkills,
      preferred_skills: j.preferredSkills,
      category: j.category,
      experience_level: j.experienceLevel,
      employment_type: j.employmentType,
    })),
    topK,
    semanticWeight,
    skillWeight
  );

  res.json({
    ...matchResult,
    weights_applied: {
      semantic: semanticWeight,
      skill: skillWeight,
    },
    disclaimer: 'Rankings reflect algorithmic semantic and skills overlap heuristics, NOT hiring probabilities.',
  });
}

export async function getMatchesByResumeId(req: AuthRequest, res: Response): Promise<void> {
  const { resumeId } = req.params;
  const userId = req.user!._id;

  const resume = await Resume.findById(resumeId);
  if (!resume) {
    res.status(404).json({ error: 'Resume not found' });
    return;
  }

  if (resume.ownerId.toString() !== userId.toString() && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Access denied: You do not own this resume.' });
    return;
  }

  const jobs = await Job.find({ isActive: true }).limit(50).lean();
  const skills = resume.analysisSummary?.detectedSkills?.map((s) => s.canonical) || [];

  const matchResult = await mlClient.matchJobs(
    resume.extractedText,
    skills,
    jobs.map((j) => ({
      id: j._id.toString(),
      title: j.title,
      company: j.company,
      location: j.location,
      description: j.description,
      required_skills: j.requiredSkills,
      preferred_skills: j.preferredSkills,
      category: j.category,
      experience_level: j.experienceLevel,
      employment_type: j.employmentType,
    })),
    10
  );

  res.json({
    resumeId,
    predictedRole: resume.analysisSummary?.predictedCategory,
    ...matchResult,
  });
}
