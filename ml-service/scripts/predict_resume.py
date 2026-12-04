#!/usr/bin/env python3
"""
predict_resume.py
CLI Prediction Tool for SkillMatch AI Resume Category Classifier.

Usage:
    python scripts/predict_resume.py --text "Experienced Python and React developer with Docker and PostgreSQL"
    python scripts/predict_resume.py --file path/to/resume.txt
"""

import os
import sys
import argparse
import json
import joblib
import numpy as np


def predict(text: str, models_dir: str = "models"):
    model_path = os.path.join(models_dir, "resume_classifier.joblib")
    metadata_path = os.path.join(models_dir, "model_metadata.json")

    if not os.path.exists(model_path):
        print(f"[ERROR] Trained model artifact not found at {model_path}.")
        print("Please train the model first by running:")
        print("    python scripts/train_classifier.py")
        sys.exit(1)

    pipeline = joblib.load(model_path)
    classes = list(pipeline.classes_)

    metadata = {}
    if os.path.exists(metadata_path):
        with open(metadata_path, "r") as f:
            metadata = json.load(f)

    # Clean text
    clean = " ".join(text.strip().split())

    # Prediction
    pred_class = pipeline.predict([clean])[0]

    # Calculate model confidence score
    confidence_info = {}
    classifier = pipeline.named_steps.get("classifier")

    if hasattr(pipeline, "predict_proba"):
        probs = pipeline.predict_proba([clean])[0]
        sorted_indices = np.argsort(probs)[::-1]
        top_k = []
        for idx in sorted_indices[:5]:
            top_k.append({
                "category": classes[idx],
                "model_confidence": round(float(probs[idx]), 4)
            })
        top_confidence = float(np.max(probs))
    elif hasattr(classifier, "decision_function"):
        decision = pipeline.decision_function([clean])[0]
        # Softmax over decision values for relative ranking
        exp_dec = np.exp(decision - np.max(decision))
        probs = exp_dec / np.sum(exp_dec)
        sorted_indices = np.argsort(probs)[::-1]
        top_k = []
        for idx in sorted_indices[:5]:
            top_k.append({
                "category": classes[idx],
                "model_confidence": round(float(probs[idx]), 4)
            })
        top_confidence = float(np.max(probs))
    else:
        top_k = [{"category": pred_class, "model_confidence": 1.0}]
        top_confidence = 1.0

    print("=" * 65)
    print("SKILLMATCH AI — RESUME ROLE CLASSIFICATION RESULT")
    print("=" * 65)
    print(f"Input Text Excerpt: '{text[:120]}...'")
    print(f"\nPREDICTED CATEGORY : {pred_class}")
    print(f"MODEL CONFIDENCE   : {top_confidence * 100:.2f}%")
    print("\nTop Ranked Category Candidates:")
    for rank, item in enumerate(top_k, 1):
        print(f"  {rank}. {item['category']:<25} ({item['model_confidence'] * 100:5.1f}%)")

    print("\n" + "-" * 65)
    print("IMPORTANT DISCLAIMER:")
    print("The classifier confidence score is a statistical model confidence")
    print("representing text similarity to training domain vocabulary.")
    print("It is NEVER a probability of getting hired, interview readiness,")
    print("or candidate qualification.")
    print("=" * 65)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Predict resume category.")
    parser.add_argument("--text", type=str, default="", help="Raw resume text string")
    parser.add_argument("--file", type=str, default="", help="Path to text resume file")
    parser.add_argument("--models-dir", type=str, default="models", help="Directory of trained models")
    args = parser.parse_args()

    input_text = ""
    if args.file:
        if os.path.exists(args.file):
            with open(args.file, "r", encoding="utf-8", errors="ignore") as f:
                input_text = f.read()
        else:
            print(f"[ERROR] File not found: {args.file}")
            sys.exit(1)
    elif args.text:
        input_text = args.text
    else:
        print("[ERROR] Please provide either --text or --file argument.")
        sys.exit(1)

    predict(input_text, args.models_dir)
