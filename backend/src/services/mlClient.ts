import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import { env } from '../config/env';

export interface MLRolePrediction {
  predicted_category: string;
  model_confidence: number;
  candidate_categories: Array<{ category: string; model_confidence: number }>;
}

export interface MLSkillItem {
  skill_id: string;
  canonical: string;
  category: string;
  matched_term: string;
  evidence: string;
  count: number;
}

export interface MLSkillExtractionResult {
  detected_skills: MLSkillItem[];
  total_detected: number;
  canonical_skills: string[];
}

export interface MLJobMatchResult {
  job_id: string;
  title: string;
  company: string;
  location: string;
  category: string;
  experience_level: string;
  employment_type: string;
  final_score: number;
  component_scores: {
    semantic_similarity: number;
    semantic_similarity_percentage: number;
    skills_overlap_ratio: number;
    skills_overlap_percentage: number;
    weights: { semantic: number; skill: number };
  };
  matched_skills: string[];
  missing_skills: string[];
  missing_preferred_skills: string[];
  model_used: string;
  score_disclaimer: string;
}

export interface MLAnalysisResult {
  extracted_text_excerpt: string;
  character_count: number;
  word_count: number;
  predicted_category: string;
  model_confidence: number;
  candidate_categories: Array<{ category: string; model_confidence: number }>;
  detected_skills: MLSkillItem[];
  canonical_skills: string[];
  ranked_jobs: MLJobMatchResult[];
  learning_recommendations: Array<{
    skill: string;
    suggested_exercise: string;
    resources: Array<{
      title: string;
      provider: string;
      url: string;
      type: string;
      difficulty: string;
      verified: boolean;
      review_notice?: string;
    }>;
  }>;
  learning_roadmap: Array<{
    step: number;
    priority_level: string;
    skill: string;
    rationale: string;
    suggested_project: string;
    resources: any[];
  }>;
  warnings: string[];
  disclaimer: string;
}

class MLClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.ML_SERVICE_URL,
      timeout: 30000,
    });
  }

  async checkHealth(): Promise<{ status: string; classifier_loaded: boolean; semantic_model_active: boolean }> {
    try {
      const response = await this.client.get('/health');
      return response.data;
    } catch (error: any) {
      console.warn(`[MLClient] ML service health check failed: ${error.message}`);
      return { status: 'offline', classifier_loaded: false, semantic_model_active: false };
    }
  }

  async extractSkills(text: string): Promise<MLSkillExtractionResult> {
    const response = await this.client.post('/extract-skills', { text });
    return response.data;
  }

  async predictRole(text: string): Promise<MLRolePrediction> {
    const response = await this.client.post('/predict-role', { text });
    return response.data;
  }

  async matchJobs(
    resumeText: string,
    resumeSkills: string[],
    jobs: any[],
    topK = 10,
    semanticWeight = 0.6,
    skillWeight = 0.4
  ): Promise<{ ranked_jobs: MLJobMatchResult[] }> {
    const response = await this.client.post('/match-jobs', {
      resume_text: resumeText,
      resume_skills: resumeSkills,
      jobs,
      top_k: topK,
      semantic_weight: semanticWeight,
      skill_weight: skillWeight,
    });
    return response.data;
  }

  async analyzeResume(filePath?: string, text?: string, jobs?: any[]): Promise<MLAnalysisResult> {
    const form = new FormData();
    if (filePath && fs.existsSync(filePath)) {
      form.append('file', fs.createReadStream(filePath));
    }
    if (text) {
      form.append('text', text);
    }
    if (jobs && jobs.length > 0) {
      form.append('jobs_json', JSON.stringify(jobs));
    }

    const response = await this.client.post('/analyze-resume', form, {
      headers: form.getHeaders(),
    });
    return response.data;
  }
}

export const mlClient = new MLClient();
