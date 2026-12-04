"""
classifier.py
Resume Job Category Classification Service Wrapper for SkillMatch AI.
"""

import os
import json
import logging
from typing import Dict, Any, List, Optional
import numpy as np
import joblib

logger = logging.getLogger(__name__)


class ResumeClassifier:
    def __init__(self, models_dir: str = "models"):
        self.models_dir = models_dir
        self.model_path = os.path.join(models_dir, "resume_classifier.joblib")
        self.metadata_path = os.path.join(models_dir, "model_metadata.json")
        self.pipeline = None
        self.metadata = {}
        self.is_loaded = False
        self._load()

    def _load(self):
        if not os.path.exists(self.model_path):
            logger.warning(f"Model file not found at {self.model_path}. Classifier will be inactive until trained.")
            self.is_loaded = False
            return

        try:
            self.pipeline = joblib.load(self.model_path)
            if os.path.exists(self.metadata_path):
                with open(self.metadata_path, "r") as f:
                    self.metadata = json.load(f)
            self.is_loaded = True
            logger.info(f"Resume classifier loaded successfully from {self.model_path}.")
        except Exception as e:
            logger.error(f"Error loading classifier pipeline: {e}")
            self.is_loaded = False

    @property
    def classes(self) -> List[str]:
        if self.is_loaded and self.pipeline is not None:
            return list(self.pipeline.classes_)
        return []

    def predict(self, text: str) -> Dict[str, Any]:
        """
        Predict job category and return ranked model confidence for all candidate classes.
        """
        if not self.is_loaded or self.pipeline is None:
            return {
                "predicted_category": "Unclassified (Model not trained)",
                "model_confidence": 0.0,
                "candidate_categories": [],
                "is_model_loaded": False
            }

        clean = " ".join(text.strip().split())
        pred = self.pipeline.predict([clean])[0]
        classes = self.classes

        classifier = self.pipeline.named_steps.get("classifier")

        if hasattr(self.pipeline, "predict_proba"):
            probs = self.pipeline.predict_proba([clean])[0]
        elif hasattr(classifier, "decision_function"):
            decision = self.pipeline.decision_function([clean])[0]
            exp_dec = np.exp(decision - np.max(decision))
            probs = exp_dec / np.sum(exp_dec)
        else:
            probs = np.zeros(len(classes))
            if pred in classes:
                probs[classes.index(pred)] = 1.0

        sorted_indices = np.argsort(probs)[::-1]
        candidates = []
        for idx in sorted_indices:
            candidates.append({
                "category": classes[idx],
                "model_confidence": round(float(probs[idx]), 4)
            })

        top_confidence = float(np.max(probs))

        return {
            "predicted_category": pred,
            "model_confidence": round(top_confidence, 4),
            "candidate_categories": candidates,
            "is_model_loaded": True
        }
