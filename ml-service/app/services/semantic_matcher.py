"""
semantic_matcher.py
Semantic Job Matching Engine using Sentence-Transformers and TF-IDF Cosine Similarity Baseline.
Features:
- Pretrained SentenceTransformer embedding model with in-memory caching.
- Cosine similarity calculation.
- Hybrid ranking: Final Score = (w_sem * sim_sem) + (w_skill * sim_skill).
- TF-IDF Cosine Similarity Baseline for comparative evaluation.
- Detailed component score breakdowns and explainability.
"""

import hashlib
import logging
from typing import List, Dict, Any, Optional, Tuple
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.services.skill_extractor import SkillExtractor

logger = logging.getLogger(__name__)


def compute_text_hash(text: str) -> str:
    return hashlib.sha256(text.strip().encode("utf-8")).hexdigest()


class SemanticMatcher:
    def __init__(
        self,
        model_name: str = "sentence-transformers/all-MiniLM-L6-v2",
        semantic_weight: float = 0.6,
        skill_weight: float = 0.4
    ):
        self.model_name = model_name
        self.semantic_weight = semantic_weight
        self.skill_weight = skill_weight
        self.skill_extractor = SkillExtractor()

        # Validate weights sum to ~1.0
        if not np.isclose(self.semantic_weight + self.skill_weight, 1.0, atol=1e-3):
            raise ValueError(f"Weights must sum to 1.0. Given: {semantic_weight} + {skill_weight} = {semantic_weight + skill_weight}")

        # Model instance and job embedding cache
        self._model = None
        self._model_load_attempted = False
        self._model_available = False
        self._embedding_cache: Dict[str, np.ndarray] = {}

    def _load_model(self):
        """Lazy load SentenceTransformer once."""
        if not self._model_load_attempted:
            self._model_load_attempted = True
            try:
                from sentence_transformers import SentenceTransformer
                logger.info(f"Loading SentenceTransformer: {self.model_name}...")
                self._model = SentenceTransformer(self.model_name)
                self._model_available = True
                logger.info("SentenceTransformer loaded successfully.")
            except Exception as e:
                logger.warning(f"Could not load SentenceTransformer '{self.model_name}': {e}. Falling back to TF-IDF baseline.")
                self._model = None
                self._model_available = False

    @property
    def is_semantic_model_active(self) -> bool:
        if not self._model_load_attempted:
            self._load_model()
        return self._model_available

    def get_embedding(self, text: str) -> Optional[np.ndarray]:
        """Generate embedding vector using SentenceTransformer, with caching."""
        if not self.is_semantic_model_active:
            return None

        text_hash = compute_text_hash(text)
        if text_hash in self._embedding_cache:
            return self._embedding_cache[text_hash]

        try:
            emb = self._model.encode(text, convert_to_numpy=True, normalize_embeddings=True)
            self._embedding_cache[text_hash] = emb
            return emb
        except Exception as e:
            logger.error(f"Error generating embedding: {e}")
            return None

    def invalidate_job_cache(self, job_text: Optional[str] = None):
        """Invalidate single job cache or entire cache."""
        if job_text:
            h = compute_text_hash(job_text)
            self._embedding_cache.pop(h, None)
        else:
            self._embedding_cache.clear()

    def rank_jobs_tfidf_baseline(
        self,
        resume_text: str,
        jobs: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Baseline matching using TF-IDF cosine similarity.
        """
        if not jobs or not resume_text.strip():
            return []

        job_texts = []
        for j in jobs:
            title = j.get("title", "")
            desc = j.get("description", "")
            skills = " ".join(j.get("required_skills", []))
            job_texts.append(f"{title}. {desc}. Required skills: {skills}")

        corpus = [resume_text] + job_texts
        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        tfidf_matrix = vectorizer.fit_transform(corpus)

        resume_vec = tfidf_matrix[0:1]
        job_vecs = tfidf_matrix[1:]

        sims = cosine_similarity(resume_vec, job_vecs)[0]

        ranked = []
        for idx, job in enumerate(jobs):
            sim_score = float(sims[idx])
            ranked.append({
                "job_id": job.get("id") or job.get("_id"),
                "title": job.get("title"),
                "tfidf_similarity": round(sim_score, 4),
                "score": round(sim_score * 100, 2)
            })

        ranked.sort(key=lambda x: x["tfidf_similarity"], reverse=True)
        return ranked

    def match_jobs(
        self,
        resume_text: str,
        resume_skills: List[str],
        jobs: List[Dict[str, Any]],
        top_k: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Rank jobs using hybrid scoring:
        Final Score = (w_sem * semantic_similarity) + (w_skill * skill_overlap_ratio)
        """
        if not jobs:
            return []

        resume_emb = self.get_embedding(resume_text) if self.is_semantic_model_active else None

        results = []

        # If semantic model is offline, calculate TF-IDF baseline for semantic score
        if resume_emb is None:
            tfidf_baseline = self.rank_jobs_tfidf_baseline(resume_text, jobs)
            tfidf_map = {str(item["job_id"]): item["tfidf_similarity"] for item in tfidf_baseline}

        for job in jobs:
            job_id = str(job.get("id") or job.get("_id") or "")
            title = job.get("title", "")
            desc = job.get("description", "")
            req_skills = job.get("required_skills", [])
            pref_skills = job.get("preferred_skills", [])

            job_full_text = f"{title}. {desc}. Required skills: {', '.join(req_skills)}"

            # 1. Semantic Similarity Component (0.0 to 1.0)
            if resume_emb is not None:
                job_emb = self.get_embedding(job_full_text)
                if job_emb is not None:
                    # Dot product of normalized vectors equals cosine similarity
                    sem_sim = float(np.dot(resume_emb, job_emb))
                    # Clamp to [0, 1] range
                    sem_sim = max(0.0, min(1.0, sem_sim))
                else:
                    sem_sim = 0.0
            else:
                sem_sim = tfidf_map.get(job_id, 0.0)

            # 2. Skill Overlap Component (0.0 to 1.0)
            gap_analysis = self.skill_extractor.analyze_skill_gap(
                resume_skills=resume_skills,
                job_required_skills=req_skills,
                job_preferred_skills=pref_skills
            )
            overlap_pct = gap_analysis["skills_overlap_percentage"]
            skill_sim = overlap_pct / 100.0

            # 3. Hybrid Ranking Score (0.0 to 100.0)
            final_raw = (self.semantic_weight * sem_sim) + (self.skill_weight * skill_sim)
            final_score = round(final_raw * 100.0, 1)

            results.append({
                "job_id": job_id,
                "title": title,
                "company": job.get("company", "Confidential"),
                "location": job.get("location", "Remote"),
                "category": job.get("category", "General"),
                "experience_level": job.get("experience_level", "Mid"),
                "employment_type": job.get("employment_type", "Full-time"),
                "final_score": final_score,
                "component_scores": {
                    "semantic_similarity": round(sem_sim, 4),
                    "semantic_similarity_percentage": round(sem_sim * 100, 1),
                    "skills_overlap_ratio": round(skill_sim, 4),
                    "skills_overlap_percentage": overlap_pct,
                    "weights": {
                        "semantic": self.semantic_weight,
                        "skill": self.skill_weight
                    }
                },
                "matched_skills": gap_analysis["matched_skills"],
                "missing_skills": gap_analysis["missing_required_skills"],
                "missing_preferred_skills": gap_analysis["missing_preferred_skills"],
                "model_used": "all-MiniLM-L6-v2" if resume_emb is not None else "TF-IDF Baseline",
                "score_disclaimer": "The final ranking score is an algorithmic match heuristic based on text and skill overlap, NOT a hiring probability."
            })

        # Sort descending by final ranking score
        results.sort(key=lambda x: x["final_score"], reverse=True)
        return results[:top_k]
