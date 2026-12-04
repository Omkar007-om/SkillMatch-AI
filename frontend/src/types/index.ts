export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  profile?: {
    headline?: string;
    bio?: string;
    targetRole?: string;
    location?: string;
  };
}

export interface SkillEvidence {
  skill_id: string;
  canonical: string;
  category: string;
  matched_term: string;
  evidence: string;
  count: number;
}

export interface ResumeAnalysisSummary {
  predictedCategory?: string;
  modelConfidence?: number;
  detectedSkills?: Array<{
    canonical: string;
    category: string;
    evidence: string;
  }>;
  warnings?: string[];
  lastAnalyzedAt?: string;
}

export interface Resume {
  _id: string;
  ownerId: string;
  originalFileName: string;
  fileSizeBytes: number;
  extractedText?: string;
  analysisSummary?: ResumeAnalysisSummary;
  createdAt: string;
  updatedAt: string;
}

export interface Job {
  _id: string;
  id?: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface ComponentScores {
  semantic_similarity: number;
  semantic_similarity_percentage: number;
  skills_overlap_ratio: number;
  skills_overlap_percentage: number;
  weights: { semantic: number; skill: number };
}

export interface JobMatch {
  job_id: string;
  title: string;
  company: string;
  location: string;
  category: string;
  experience_level: string;
  employment_type: string;
  final_score: number;
  component_scores: ComponentScores;
  matched_skills: string[];
  missing_skills: string[];
  missing_preferred_skills: string[];
  model_used: string;
  score_disclaimer: string;
}

export interface SavedJob {
  _id: string;
  userId: string;
  jobId: Job;
  createdAt: string;
}

export type ApplicationStatus = 'Applied' | 'Interviewing' | 'Offer' | 'Rejected' | 'Withdrawn';

export interface Application {
  _id: string;
  userId: string;
  jobId: Job;
  status: ApplicationStatus;
  appliedDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface LearningResource {
  title: string;
  provider: string;
  url: string;
  type: string;
  difficulty: string;
  verified: boolean;
  review_notice?: string;
}

export interface LearningRoadmapStep {
  step: number;
  priority_level: string;
  skill: string;
  rationale: string;
  suggested_project: string;
  resources: LearningResource[];
}

export interface DashboardSummary {
  user: User;
  metrics: {
    totalResumes: number;
    savedJobsCount: number;
    totalApplications: number;
    activeJobsInPlatform: number;
    applicationStatuses: Record<string, number>;
  };
  latestResume: {
    id: string;
    fileName: string;
    predictedCategory?: string;
    modelConfidence?: number;
    skillsCount: number;
    updatedAt: string;
  } | null;
  recentApplications: Application[];
}

export interface AdminAnalytics {
  platformSummary: {
    totalUsers: number;
    totalResumes: number;
    totalJobs: number;
    activeJobs: number;
    inactiveJobs: number;
    totalApplications: number;
  };
  jobsByCategory: Array<{ category: string; count: number }>;
  applicationsByStatus: Array<{ status: string; count: number }>;
  privacyNotice: string;
}
