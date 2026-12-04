"""
main.py
FastAPI Microservice for SkillMatch AI Intelligent Resume Analysis & Job Matching Platform.
"""

import os
import json
import logging
from contextlib import asynccontextmanager
from typing import Optional, List

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.schemas import (
    HealthResponse,
    MetricsResponse,
    PredictRoleRequest,
    PredictRoleResponse,
    ExtractSkillsRequest,
    ExtractSkillsResponse,
    MatchJobsRequest,
    MatchJobsResponse,
    AnalyzeResumeResponse,
    JobItem
)
from app.services.classifier import ResumeClassifier
from app.services.skill_extractor import SkillExtractor
from app.services.semantic_matcher import SemanticMatcher
from app.services.resume_parser import ResumeParser
from app.services.learning_recommender import LearningRecommender

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("skillmatch-ml")

# Global service singletons
classifier: ResumeClassifier = ResumeClassifier(models_dir=settings.MODELS_DIR)
skill_extractor: SkillExtractor = SkillExtractor()
semantic_matcher: SemanticMatcher = SemanticMatcher(
    model_name=settings.EMBEDDING_MODEL_NAME,
    semantic_weight=settings.DEFAULT_SEMANTIC_WEIGHT,
    skill_weight=settings.DEFAULT_SKILL_WEIGHT
)
resume_parser: ResumeParser = ResumeParser()
learning_recommender: LearningRecommender = LearningRecommender()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing SkillMatch AI ML Services...")
    # Pre-warm semantic matcher if available
    _ = semantic_matcher.is_semantic_model_active
    logger.info("ML Services initialized successfully.")
    yield
    logger.info("Shutting down ML Services...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="High-performance ML inference API for resume analysis, skill extraction, and semantic job matching.",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    """Service health and model readiness check."""
    return HealthResponse(
        status="ok",
        version=settings.VERSION,
        classifier_loaded=classifier.is_loaded if classifier else False,
        classifier_model_name=classifier.metadata.get("model_name") if classifier and classifier.is_loaded else None,
        classes_available=classifier.classes if classifier else [],
        semantic_model_active=semantic_matcher.is_semantic_model_active if semantic_matcher else False,
        semantic_model_name=settings.EMBEDDING_MODEL_NAME,
        is_synthetic_training=classifier.metadata.get("is_synthetic_training", False) if classifier else False
    )


@app.get("/metrics", response_model=MetricsResponse, tags=["Evaluation"])
async def get_metrics():
    """Retrieve classifier evaluation and semantic ranking benchmarks."""
    eval_path = os.path.join(settings.REPORTS_DIR, "evaluation_metrics.json")
    ranking_path = os.path.join(settings.REPORTS_DIR, "ranking_evaluation_metrics.json")

    eval_data = None
    ranking_data = None

    if os.path.exists(eval_path):
        with open(eval_path, "r") as f:
            eval_data = json.load(f)

    if os.path.exists(ranking_path):
        with open(ranking_path, "r") as f:
            ranking_data = json.load(f)

    return MetricsResponse(
        model_metadata=classifier.metadata if classifier else {},
        evaluation_metrics=eval_data,
        ranking_metrics=ranking_data
    )


@app.post("/predict-role", response_model=PredictRoleResponse, tags=["Inference"])
async def predict_role(request: PredictRoleRequest):
    """Predict top job category and confidence distribution for given resume text."""
    if not classifier or not classifier.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Resume classifier model artifact not found. Please train the model first."
        )

    res = classifier.predict(request.text)
    return PredictRoleResponse(
        predicted_category=res["predicted_category"],
        model_confidence=res["model_confidence"],
        candidate_categories=res["candidate_categories"]
    )


@app.post("/extract-skills", response_model=ExtractSkillsResponse, tags=["Inference"])
async def extract_skills(request: ExtractSkillsRequest):
    """Extract skills with textual evidence snippets from text."""
    evidence_list = skill_extractor.extract_skills_with_evidence(request.text)
    canonicals = [e["canonical"] for e in evidence_list]
    return ExtractSkillsResponse(
        detected_skills=evidence_list,
        total_detected=len(evidence_list),
        canonical_skills=canonicals
    )


@app.post("/match-jobs", response_model=MatchJobsResponse, tags=["Inference"])
async def match_jobs(request: MatchJobsRequest):
    """Rank candidate jobs using hybrid semantic similarity and skill overlap."""
    jobs_dict = [j.model_dump() for j in request.jobs]

    matcher = semantic_matcher
    if request.semantic_weight is not None and request.skill_weight is not None:
        if abs((request.semantic_weight + request.skill_weight) - 1.0) > 1e-3:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Semantic weight ({request.semantic_weight}) and Skill weight ({request.skill_weight}) must sum to 1.0."
            )
        matcher = SemanticMatcher(
            model_name=settings.EMBEDDING_MODEL_NAME,
            semantic_weight=request.semantic_weight,
            skill_weight=request.skill_weight
        )

    skills = request.resume_skills
    if not skills:
        skills = skill_extractor.extract_skill_names(request.resume_text)

    ranked = matcher.match_jobs(
        resume_text=request.resume_text,
        resume_skills=skills,
        jobs=jobs_dict,
        top_k=request.top_k
    )

    return MatchJobsResponse(
        ranked_jobs=ranked,
        total_evaluated=len(jobs_dict),
        weights_used={"semantic": matcher.semantic_weight, "skill": matcher.skill_weight},
        ranking_algorithm="Hybrid: Cosine Similarity + Skill Overlap Ratio"
    )


@app.post("/analyze-resume", response_model=AnalyzeResumeResponse, tags=["Inference"])
async def analyze_resume(
    file: Optional[UploadFile] = File(None),
    text: Optional[str] = Form(None),
    jobs_json: Optional[str] = Form(None),
    target_role: Optional[str] = Form(None)
):
    """
    Combined analysis endpoint.
    Accepts PDF upload or raw text.
    Extracts text, predicts role, detects skills with evidence, ranks candidate jobs,
    and returns personalized learning roadmaps for detected gaps.
    """
    resume_text = ""
    warnings = []
    char_count = 0
    word_count = 0

    if file is not None:
        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF resume documents (.pdf) are supported."
            )
        file_bytes = await file.read()
        if len(file_bytes) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="File size exceeds maximum limit of 10 MB."
            )
        parsed = resume_parser.extract_text_from_pdf_bytes(file_bytes, filename=file.filename)
        resume_text = parsed["text"]
        warnings.extend(parsed["warnings"])
        char_count = parsed["character_count"]
        word_count = parsed["word_count"]
    elif text:
        resume_text = text.strip()
        char_count = len(resume_text)
        word_count = len(resume_text.split())
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either a PDF file or text content must be provided."
        )

    if not resume_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract readable text from resume. Ensure the PDF contains text or provide raw text."
        )

    # 1. Predict Role
    if classifier and classifier.is_loaded:
        clf_res = classifier.predict(resume_text)
        pred_category = clf_res["predicted_category"]
        conf = clf_res["model_confidence"]
        candidates = clf_res["candidate_categories"]
    else:
        pred_category = "Software Developer (Default - Model Unloaded)"
        conf = 0.50
        candidates = []
        warnings.append("Classifier model artifact is not currently loaded; returned default category.")

    # 2. Extract Skills
    skills_evidence = skill_extractor.extract_skills_with_evidence(resume_text)
    canonical_skills = [s["canonical"] for s in skills_evidence]

    # 3. Match Jobs (if provided)
    candidate_jobs = []
    if jobs_json:
        try:
            parsed_jobs = json.loads(jobs_json)
            if isinstance(parsed_jobs, list):
                candidate_jobs = parsed_jobs
        except Exception:
            warnings.append("Failed to parse provided jobs_json; skipping job matching.")

    ranked_jobs = []
    if candidate_jobs:
        ranked_jobs = semantic_matcher.match_jobs(
            resume_text=resume_text,
            resume_skills=canonical_skills,
            jobs=candidate_jobs,
            top_k=10
        )

    # 4. Determine Gaps & Learning Roadmap
    # Collect missing skills across top ranked jobs or target role
    all_missing = []
    for rj in ranked_jobs[:3]:
        for ms in rj["missing_skills"]:
            if ms not in all_missing:
                all_missing.append(ms)

    # If no jobs provided, suggest general growth skills for the predicted role
    if not all_missing:
        role_skills_map = {
            "Software Developer": ["TypeScript", "Docker", "PostgreSQL", "CI/CD"],
            "Data Science": ["Python", "scikit-learn", "PostgreSQL", "Machine Learning"],
            "DevOps Engineer": ["Kubernetes", "AWS", "CI/CD", "Docker"],
            "Machine Learning": ["PyTorch", "FastAPI", "Transformers", "Docker"]
        }
        for s in role_skills_map.get(pred_category, ["Docker", "TypeScript"]):
            if s not in canonical_skills and s not in all_missing:
                all_missing.append(s)

    learning_recs = learning_recommender.recommend_for_skills(all_missing[:5])
    roadmap = learning_recommender.generate_roadmap(all_missing[:5], target_role=pred_category)

    # Safe excerpt (first 300 chars)
    excerpt = resume_text[:300] + ("..." if len(resume_text) > 300 else "")

    return AnalyzeResumeResponse(
        extracted_text_excerpt=excerpt,
        character_count=char_count,
        word_count=word_count,
        predicted_category=pred_category,
        model_confidence=conf,
        candidate_categories=candidates,
        detected_skills=skills_evidence,
        canonical_skills=canonical_skills,
        ranked_jobs=ranked_jobs,
        learning_recommendations=learning_recs,
        learning_roadmap=roadmap,
        warnings=warnings
    )
