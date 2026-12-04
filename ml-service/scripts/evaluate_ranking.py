#!/usr/bin/env python3
"""
evaluate_ranking.py
Ranking Evaluation Framework for SkillMatch AI Semantic Job Matching.

Measures Information Retrieval Metrics:
- Precision@5
- Recall@5
- NDCG@5 (Normalized Discounted Cumulative Gain at rank 5)

Uses an explicitly labeled evaluation query set with graded relevance judgments (0 = Irrelevant, 1 = Partially Relevant, 2 = Highly Relevant).
"""

import os
import sys
import json
import argparse
import numpy as np
from typing import List, Dict, Any

# Add parent directory to path to allow importing app modules
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.semantic_matcher import SemanticMatcher
from app.services.skill_extractor import SkillExtractor


# Benchmark queries & candidate jobs with ground-truth graded relevance (Scale: 0 to 2)
# Documented: Small curated benchmark set for offline validation and regression testing.
EVALUATION_QUERIES = [
    {
        "query_id": "q1_fullstack",
        "resume_title": "Full Stack Web Developer",
        "resume_text": "Experienced full stack software engineer proficient in React, TypeScript, Node.js, Express, PostgreSQL, Docker, Git. Built REST APIs and responsive web interfaces.",
        "resume_skills": ["React", "TypeScript", "Node.js", "Express.js", "PostgreSQL", "Docker", "Git", "REST APIs"]
    },
    {
        "query_id": "q2_data_scientist",
        "resume_title": "Data Scientist",
        "resume_text": "Data scientist with expertise in Python, pandas, NumPy, scikit-learn, SQL, data analysis, exploratory data analysis, machine learning algorithms, and data visualization with Seaborn.",
        "resume_skills": ["Python", "pandas", "NumPy", "scikit-learn", "SQL", "Machine Learning"]
    },
    {
        "query_id": "q3_devops",
        "resume_title": "DevOps & Cloud Engineer",
        "resume_text": "DevOps engineer with 4 years hands-on experience in AWS, Kubernetes, Docker, Terraform, CI/CD pipelines, GitHub Actions, and Linux infrastructure automation.",
        "resume_skills": ["AWS", "Kubernetes", "Docker", "Terraform", "CI/CD", "Linux"]
    }
]

CANDIDATE_JOBS = [
    {
        "id": "job_1",
        "title": "Full Stack React/Node Developer",
        "description": "Looking for a full stack engineer skilled in React, TypeScript, Node.js, and PostgreSQL to build scalable web products.",
        "required_skills": ["React", "TypeScript", "Node.js", "PostgreSQL"],
        "preferred_skills": ["Docker", "Git"]
    },
    {
        "id": "job_2",
        "title": "Backend Java Developer",
        "description": "Enterprise software company seeking Java and Spring Boot engineer with Kafka and microservices experience.",
        "required_skills": ["Java", "Spring Boot", "Microservices"],
        "preferred_skills": ["Docker", "Kubernetes"]
    },
    {
        "id": "job_3",
        "title": "Data Scientist / ML Analyst",
        "description": "Join our data team to build predictive models and analyze user behavior using Python, SQL, pandas, and scikit-learn.",
        "required_skills": ["Python", "SQL", "pandas", "scikit-learn"],
        "preferred_skills": ["Machine Learning", "Tableau"]
    },
    {
        "id": "job_4",
        "title": "Cloud DevOps & Platform Engineer",
        "description": "Responsible for managing AWS infrastructure, Kubernetes clusters, Docker containerization, and automated CI/CD deployment pipelines.",
        "required_skills": ["AWS", "Kubernetes", "Docker", "Terraform", "CI/CD"],
        "preferred_skills": ["Linux", "Python"]
    },
    {
        "id": "job_5",
        "title": "Frontend React Specialist",
        "description": "Build high-performance web applications using React, Next.js, and Tailwind CSS with modern UI principles.",
        "required_skills": ["React", "JavaScript", "HTML5", "CSS3"],
        "preferred_skills": ["TypeScript"]
    },
    {
        "id": "job_6",
        "title": "Database Administrator (PostgreSQL)",
        "description": "Manage database backups, indexing, performance tuning, and high availability on PostgreSQL and MySQL.",
        "required_skills": ["PostgreSQL", "MySQL", "SQL"],
        "preferred_skills": ["Linux"]
    }
]

# Ground truth relevance judgements (0 = Irrelevant, 1 = Partially Relevant, 2 = Highly Relevant)
GROUND_TRUTH: Dict[str, Dict[str, int]] = {
    "q1_fullstack": {
        "job_1": 2,  # Full Stack React/Node
        "job_5": 1,  # Frontend React
        "job_6": 1,  # PostgreSQL DBA
        "job_2": 0,  # Java Backend
        "job_3": 0,  # Data Scientist
        "job_4": 0   # DevOps
    },
    "q2_data_scientist": {
        "job_3": 2,  # Data Scientist
        "job_6": 1,  # Database Admin (SQL overlap)
        "job_1": 0,
        "job_2": 0,
        "job_4": 0,
        "job_5": 0
    },
    "q3_devops": {
        "job_4": 2,  # Cloud DevOps Engineer
        "job_1": 1,  # Has Docker in preferred
        "job_2": 1,  # Has K8s in preferred
        "job_3": 0,
        "job_5": 0,
        "job_6": 0
    }
}


def dcg_at_k(r: List[int], k: int) -> float:
    """Discounted Cumulative Gain at rank k."""
    r = np.asarray(r, dtype=float)[:k]
    if r.size == 0:
        return 0.0
    return float(np.sum((2**r - 1) / np.log2(np.arange(2, r.size + 2))))


def ndcg_at_k(r: List[int], k: int) -> float:
    """Normalized Discounted Cumulative Gain at rank k."""
    dcg = dcg_at_k(r, k)
    ideal_r = sorted(r, reverse=True)
    idcg = dcg_at_k(ideal_r, k)
    if idcg == 0:
        return 0.0
    return dcg / idcg


def evaluate_ranking(reports_dir: str = "reports") -> Dict[str, Any]:
    os.makedirs(reports_dir, exist_ok=True)
    print("=" * 70)
    print("SKILLMATCH AI — SEMANTIC RANKING EVALUATION (IR METRICS)")
    print("=" * 70)

    matcher = SemanticMatcher(semantic_weight=0.6, skill_weight=0.4)
    print(f"Semantic Model Active: {matcher.is_semantic_model_active} ({matcher.model_name})")
    print(f"Evaluating {len(EVALUATION_QUERIES)} queries across {len(CANDIDATE_JOBS)} candidate jobs.\n")

    p5_list = []
    r5_list = []
    ndcg5_list = []
    query_results = []

    for q in EVALUATION_QUERIES:
        qid = q["query_id"]
        gt = GROUND_TRUTH.get(qid, {})
        # Total relevant documents for recall (relevance >= 1)
        total_relevant = sum(1 for score in gt.values() if score >= 1)

        ranked_jobs = matcher.match_jobs(
            resume_text=q["resume_text"],
            resume_skills=q["resume_skills"],
            jobs=CANDIDATE_JOBS,
            top_k=5
        )

        ranked_job_ids = [str(item["job_id"]) for item in ranked_jobs]
        relevance_scores = [gt.get(jid, 0) for jid in ranked_job_ids]

        # Precision@5: binary relevance (score >= 1) / 5
        hits = sum(1 for s in relevance_scores if s >= 1)
        p5 = hits / 5.0

        # Recall@5
        r5 = (hits / total_relevant) if total_relevant > 0 else 0.0

        # NDCG@5
        # Pad relevance scores with 0 if fewer than 5 items
        all_gt_scores = list(gt.values())
        ndcg5 = ndcg_at_k(relevance_scores, k=5)

        p5_list.append(p5)
        r5_list.append(r5)
        ndcg5_list.append(ndcg5)

        query_results.append({
            "query_id": qid,
            "resume_title": q["resume_title"],
            "ranked_ids": ranked_job_ids,
            "relevance_vector": relevance_scores,
            "precision_at_5": round(p5, 4),
            "recall_at_5": round(r5, 4),
            "ndcg_at_5": round(ndcg5, 4)
        })

        print(f"Query [{qid}]: P@5={p5:.3f} | R@5={r5:.3f} | NDCG@5={ndcg5:.3f}")

    mean_p5 = float(np.mean(p5_list))
    mean_r5 = float(np.mean(r5_list))
    mean_ndcg5 = float(np.mean(ndcg5_list))

    print("\n" + "-" * 50)
    print("AVERAGE RANKING EVALUATION METRICS:")
    print(f"  Mean Precision@5 : {mean_p5:.4f}")
    print(f"  Mean Recall@5    : {mean_r5:.4f}")
    print(f"  Mean NDCG@5      : {mean_ndcg5:.4f}")
    print("-" * 50)

    report = {
        "benchmark_metadata": {
            "num_queries": len(EVALUATION_QUERIES),
            "num_jobs": len(CANDIDATE_JOBS),
            "relevance_scale": "0 = Irrelevant, 1 = Partially Relevant, 2 = Highly Relevant",
            "semantic_model": matcher.model_name if matcher.is_semantic_model_active else "TF-IDF Baseline",
            "weights": {
                "semantic_weight": 0.6,
                "skill_weight": 0.4
            },
            "limitations": "Evaluated on a small, curated set of 3 queries and 6 jobs. Useful for regression testing and interface verification, but not statistically representative of all employment domains."
        },
        "aggregate_metrics": {
            "mean_precision_at_5": round(mean_p5, 4),
            "mean_recall_at_5": round(mean_r5, 4),
            "mean_ndcg_at_5": round(mean_ndcg5, 4)
        },
        "query_details": query_results
    }

    report_path = os.path.join(reports_dir, "ranking_evaluation_metrics.json")
    with open(report_path, "w") as f:
        json.dump(report, f, indent=2)
    print(f"Saved ranking metrics to: {report_path}")
    print("=" * 70)

    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate semantic job ranking.")
    parser.add_argument("--reports-dir", type=str, default="reports", help="Directory for reports")
    args = parser.parse_args()

    evaluate_ranking(args.reports_dir)
