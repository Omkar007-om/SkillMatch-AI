"""
schemas.py
Pydantic Request and Response Schemas for SkillMatch AI ML Service.
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field


# Health & Metrics
class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "1.0.0"
    classifier_loaded: bool
    classifier_model_name: Optional[str] = None
    classes_available: List[str] = []
    semantic_model_active: bool
    semantic_model_name: str
    is_synthetic_training: bool = False


class MetricsResponse(BaseModel):
    model_metadata: Dict[str, Any]
    evaluation_metrics: Optional[Dict[str, Any]] = None
    ranking_metrics: Optional[Dict[str, Any]] = None


# Role Prediction
class PredictRoleRequest(BaseModel):
    text: str = Field(..., min_length=10, max_length=100000, description="Resume text to classify")


class CategoryScore(BaseModel):
    category: str
    model_confidence: float


class PredictRoleResponse(BaseModel):
    predicted_category: str
    model_confidence: float
    confidence_scale: str = "0.0 - 1.0 (Statistical model confidence, NOT hiring probability)"
    candidate_categories: List[CategoryScore]
    disclaimer: str = "Classifier confidence reflects vocabulary similarity to training data. It is never a hiring probability or qualification score."


# Skill Extraction
class ExtractSkillsRequest(BaseModel):
    text: str = Field(..., min_length=5, max_length=100000, description="Text to extract skills from")


class SkillEvidence(BaseModel):
    skill_id: str
    canonical: str
    category: str
    matched_term: str
    evidence: str
    count: int = 1


class ExtractSkillsResponse(BaseModel):
    detected_skills: List[SkillEvidence]
    total_detected: int
    canonical_skills: List[str]


# Job Matching
class JobItem(BaseModel):
    id: Optional[str] = None
    _id: Optional[str] = None
    title: str
    company: Optional[str] = "Confidential"
    location: Optional[str] = "Remote"
    description: str
    required_skills: List[str] = []
    preferred_skills: List[str] = []
    category: Optional[str] = "General"
    experience_level: Optional[str] = "Mid"
    employment_type: Optional[str] = "Full-time"


class MatchJobsRequest(BaseModel):
    resume_text: str = Field(..., min_length=10, max_length=100000)
    resume_skills: List[str] = []
    jobs: List[JobItem]
    top_k: int = Field(default=10, ge=1, le=100)
    semantic_weight: Optional[float] = Field(default=0.6, ge=0.0, le=1.0)
    skill_weight: Optional[float] = Field(default=0.4, ge=0.0, le=1.0)


class ComponentScores(BaseModel):
    semantic_similarity: float
    semantic_similarity_percentage: float
    skills_overlap_ratio: float
    skills_overlap_percentage: float
    weights: Dict[str, float]


class JobMatchResult(BaseModel):
    job_id: str
    title: str
    company: str
    location: str
    category: str
    experience_level: str
    employment_type: str
    final_score: float
    component_scores: ComponentScores
    matched_skills: List[str]
    missing_skills: List[str]
    missing_preferred_skills: List[str]
    model_used: str
    score_disclaimer: str


class MatchJobsResponse(BaseModel):
    ranked_jobs: List[JobMatchResult]
    total_evaluated: int
    weights_used: Dict[str, float]
    ranking_algorithm: str


# Combined Resume Analysis (Uploaded PDF or Raw Text)
class AnalyzeResumeRequest(BaseModel):
    text: Optional[str] = None
    jobs: Optional[List[JobItem]] = []
    target_role: Optional[str] = None


class ResourceItem(BaseModel):
    title: str
    provider: str
    url: str
    type: str
    difficulty: str
    verified: bool
    review_notice: Optional[str] = None


class LearningRecommendation(BaseModel):
    skill: str
    suggested_exercise: str
    resources: List[ResourceItem]


class RoadmapStep(BaseModel):
    step: int
    priority_level: str
    skill: str
    rationale: str
    suggested_project: str
    resources: List[ResourceItem]


class AnalyzeResumeResponse(BaseModel):
    extracted_text_excerpt: str
    character_count: int
    word_count: int
    predicted_category: str
    model_confidence: float
    candidate_categories: List[CategoryScore]
    detected_skills: List[SkillEvidence]
    canonical_skills: List[str]
    ranked_jobs: List[JobMatchResult]
    learning_recommendations: List[LearningRecommendation]
    learning_roadmap: List[RoadmapStep]
    warnings: List[str] = []
    disclaimer: str = "SkillMatch AI provides decision-support analytics only. Match scores represent text & skill overlap heuristics, not hiring guarantees."
