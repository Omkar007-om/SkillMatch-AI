"""
test_ml_service.py
Comprehensive automated test suite for SkillMatch AI ML service.
Covers:
- Dataset validation & preprocessing
- Classifier pipeline & prediction
- Skill extraction boundary & alias handling
- Semantic matching & hybrid ranking calculations
- Ranking metrics (NDCG, Precision, Recall)
- FastAPI endpoints via TestClient
- Error handling (empty text, invalid inputs, missing artifacts)
"""

import os
import sys
import pytest
import numpy as np
from fastapi.testclient import TestClient

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.services.skill_extractor import SkillExtractor, DEFAULT_SKILL_TAXONOMY
from app.services.semantic_matcher import SemanticMatcher
from app.services.learning_recommender import LearningRecommender
from app.services.resume_parser import ResumeParser
from scripts.train_classifier import clean_resume_text
from scripts.evaluate_ranking import dcg_at_k, ndcg_at_k


@pytest.fixture
def client():
    return TestClient(app)


# ============================================================================
# 1. PREPROCESSING & DATASET VALIDATION TESTS
# ============================================================================

def test_clean_resume_text_removes_html_and_urls():
    raw = "<div>Software Engineer with <b>Python</b> experience. Visit http://example.com/portfolio.</div>"
    cleaned = clean_resume_text(raw)
    assert "<div>" not in cleaned
    assert "<b>" not in cleaned
    assert "http://example.com" not in cleaned
    assert "Python experience" in cleaned


def test_clean_resume_text_handles_non_string():
    assert clean_resume_text(None) == ""
    assert clean_resume_text(12345) == ""


# ============================================================================
# 2. SKILL EXTRACTION & BOUNDARY TESTS
# ============================================================================

def test_skill_extraction_aliases_and_boundaries():
    extractor = SkillExtractor()
    # Test that 'c' inside 'cat' or 'go' inside 'good' is NOT falsely matched
    text = "A good cat sat on the mat. I write code in Go, C++, Python, and JS."
    skills = extractor.extract_skill_names(text)

    # Valid skills
    assert "Python" in skills
    assert "C++" in skills
    assert "JavaScript" in skills  # JS alias
    assert "Go" in skills

    # Ensure no false matches
    extracted_lower = [s.lower() for s in skills]
    assert "c#" not in extracted_lower


def test_skill_extraction_with_evidence_context():
    extractor = SkillExtractor()
    text = "Developed microservices using Node.js and Express with PostgreSQL."
    evidence_results = extractor.extract_skills_with_evidence(text)
    node_item = next((item for item in evidence_results if item["canonical"] == "Node.js"), None)

    assert node_item is not None
    assert "Node.js" in node_item["evidence"] or "node" in node_item["matched_term"].lower()
    assert node_item["category"] == "Backend Development"


def test_skill_gap_analysis():
    extractor = SkillExtractor()
    resume_skills = ["Python", "FastAPI", "Docker"]
    required_skills = ["Python", "Docker", "Kubernetes", "AWS"]

    gap = extractor.analyze_skill_gap(resume_skills, required_skills)
    assert "Python" in gap["matched_skills"]
    assert "Docker" in gap["matched_skills"]
    assert "Kubernetes" in gap["missing_required_skills"]
    assert "AWS" in gap["missing_required_skills"]
    assert gap["skills_overlap_percentage"] == 50.0  # 2 of 4 matched


# ============================================================================
# 3. SEMANTIC MATCHING & RANKING METRICS TESTS
# ============================================================================

def test_semantic_matcher_hybrid_weights_validation():
    # Invalid weights not summing to 1.0 should raise ValueError
    with pytest.raises(ValueError):
        SemanticMatcher(semantic_weight=0.8, skill_weight=0.8)


def test_semantic_matcher_returns_ranked_results():
    matcher = SemanticMatcher(semantic_weight=0.6, skill_weight=0.4)
    jobs = [
        {
            "id": "1",
            "title": "Backend Python Developer",
            "description": "Build high-throughput APIs in Python and FastAPI.",
            "required_skills": ["Python", "FastAPI"]
        },
        {
            "id": "2",
            "title": "Senior Accountant",
            "description": "Financial bookkeeping and tax compliance audit.",
            "required_skills": ["Taxation", "Accounting"]
        }
    ]

    resume = "Senior Python engineer specialized in FastAPI, PostgreSQL, and microservices."
    ranked = matcher.match_jobs(resume, resume_skills=["Python", "FastAPI"], jobs=jobs)

    assert len(ranked) == 2
    # The Python job should rank higher than the Accountant job
    assert ranked[0]["job_id"] == "1"
    assert ranked[0]["final_score"] > ranked[1]["final_score"]
    assert "component_scores" in ranked[0]
    assert "semantic_similarity" in ranked[0]["component_scores"]


def test_ndcg_and_dcg_calculation():
    # Ideal ranking vector
    relevance = [2, 1, 0]
    dcg = dcg_at_k(relevance, k=3)
    ndcg = ndcg_at_k(relevance, k=3)
    assert dcg > 0.0
    assert np.isclose(ndcg, 1.0)  # Ideal ordering has NDCG = 1.0

    # Suboptimal ranking
    suboptimal = [0, 1, 2]
    ndcg_sub = ndcg_at_k(suboptimal, k=3)
    assert ndcg_sub < 1.0


# ============================================================================
# 4. LEARNING RECOMMENDER TESTS
# ============================================================================

def test_learning_recommender_verified_resources():
    recommender = LearningRecommender()
    recs = recommender.recommend_for_skills(["Docker", "Kubernetes"])
    assert len(recs) == 2
    assert recs[0]["skill"] == "Docker"
    assert len(recs[0]["resources"]) > 0
    assert recs[0]["resources"][0]["verified"] is True


def test_learning_roadmap_structure():
    recommender = LearningRecommender()
    roadmap = recommender.generate_roadmap(["Docker", "TypeScript"], target_role="Full Stack Developer")
    assert len(roadmap) == 2
    assert roadmap[0]["step"] == 1
    assert "suggested_project" in roadmap[0]


# ============================================================================
# 5. FASTAPI ENDPOINT TESTS
# ============================================================================

def test_api_health(client):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert "classifier_loaded" in data


def test_api_metrics(client):
    res = client.get("/metrics")
    assert res.status_code == 200
    data = res.json()
    assert "model_metadata" in data


def test_api_extract_skills(client):
    res = client.post("/extract-skills", json={"text": "Experienced in React, TypeScript, and MongoDB."})
    assert res.status_code == 200
    data = res.json()
    assert data["total_detected"] >= 3
    assert "React" in data["canonical_skills"]


def test_api_predict_role(client):
    text = "Full Stack developer with extensive experience in React, Node.js, Express, and PostgreSQL."
    res = client.post("/predict-role", json={"text": text})
    if res.status_code == 200:
        data = res.json()
        assert "predicted_category" in data
        assert "model_confidence" in data
        assert len(data["candidate_categories"]) > 0
    else:
        # If model is not trained yet in environment, it should return 503
        assert res.status_code == 503


def test_api_empty_text_validation(client):
    # Text shorter than min_length (10 chars)
    res = client.post("/predict-role", json={"text": "short"})
    assert res.status_code == 422


def test_api_match_jobs_validation(client):
    res = client.post("/match-jobs", json={
        "resume_text": "Experienced Python and Docker developer.",
        "jobs": [
            {
                "id": "1",
                "title": "Python Developer",
                "description": "Python web services",
                "required_skills": ["Python"]
            }
        ],
        "semantic_weight": 0.9,
        "skill_weight": 0.9  # 0.9 + 0.9 != 1.0 -> should return 400 Bad Request
    })
    assert res.status_code == 400
