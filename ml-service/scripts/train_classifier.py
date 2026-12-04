#!/usr/bin/env python3
"""
train_classifier.py
Supervised Resume Job-Category Classification Pipeline for SkillMatch AI.

Trains and compares:
1. TF-IDF + Logistic Regression (class_weight='balanced')
2. TF-IDF + Linear Support Vector Machine (LinearSVC, class_weight='balanced')

Includes:
- Text normalization & deduplication to prevent data leakage
- Stratified Train / Test split
- Pipeline serialization (joblib)
- Evaluation reports (metrics JSON & confusion matrix PNG)
"""

import os
import sys
import json
import re
import argparse
import numpy as np
import pandas as pd
import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix
)


def clean_resume_text(text: str) -> str:
    """Conservative text cleaning for resume text."""
    if not isinstance(text, str):
        return ""
    # Strip HTML tags if present
    text = re.sub(r"<[^>]+>", " ", text)
    # Remove URLs
    text = re.sub(r"http\S+|www\.\S+", " ", text)
    # Normalize whitespaces and newlines
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def train_and_evaluate(data_path: str, models_dir: str = "models", reports_dir: str = "reports"):
    os.makedirs(models_dir, exist_ok=True)
    os.makedirs(reports_dir, exist_ok=True)

    print("=" * 70)
    print("SKILLMATCH AI — RESUME CLASSIFIER TRAINING PIPELINE")
    print("=" * 70)
    print(f"Loading dataset from: {data_path}")

    if not os.path.exists(data_path):
        print(f"[ERROR] Dataset file not found: {data_path}")
        print("Please review data/sample/download_instructions.md to obtain real data.")
        sys.exit(1)

    df = pd.read_csv(data_path)
    total_raw = len(df)
    print(f"Loaded {total_raw} raw records.")

    # Detect text and category column names
    text_cols = [c for c in df.columns if any(k in c.lower() for k in ["resume_str", "resume", "text", "description"])]
    cat_cols = [c for c in df.columns if any(k in c.lower() for k in ["category", "role", "label", "target"])]

    text_col = text_cols[0] if text_cols else df.columns[1]
    cat_col = cat_cols[0] if cat_cols else df.columns[0]

    print(f"Using text column: '{text_col}', category column: '{cat_col}'")

    # Clean text
    df["clean_text"] = df[text_col].apply(clean_resume_text)
    df["clean_category"] = df[cat_col].astype(str).str.strip()

    # Filter out empty or too short resumes
    valid_mask = (df["clean_text"].str.len() >= 20) & (df["clean_category"].str.len() > 0)
    df = df[valid_mask].copy()
    print(f"Retained {len(df)} records after removing empty/short records.")

    # Deduplicate based on text to prevent leakage between train and test splits
    df["_hash"] = df["clean_text"].str.lower().str.replace(r"\s+", "", regex=True)
    initial_len = len(df)
    df = df.drop_duplicates(subset=["_hash"]).copy()
    dropped_dupes = initial_len - len(df)
    print(f"Removed {dropped_dupes} duplicate resumes to avoid data leakage.")

    # Filter rare classes (minimum 2 samples required for stratified split)
    class_counts = df["clean_category"].value_counts()
    viable_classes = class_counts[class_counts >= 2].index.tolist()
    df = df[df["clean_category"].isin(viable_classes)].copy()

    classes = sorted(df["clean_category"].unique())
    print(f"Number of classes after filtering: {len(classes)}")
    print(f"Classes: {classes}")

    X = df["clean_text"].values
    y = df["clean_category"].values

    # Stratified split: 80% train, 20% test
    # (or 70/30 if very small sample)
    test_size = 0.2 if len(df) >= 30 else 0.3
    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=test_size,
        random_state=42,
        stratify=y
    )

    print(f"\nDataset Splits:")
    print(f"  - Training samples: {len(X_train)}")
    print(f"  - Test samples: {len(X_test)}")

    # 1. Pipeline A: TF-IDF + Logistic Regression
    print("\n[1/2] Training TF-IDF + Logistic Regression (Balanced)...")
    pipe_lr = Pipeline([
        ("tfidf", TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=10000,
            sublinear_tf=True,
            stop_words="english"
        )),
        ("classifier", LogisticRegression(
            C=1.0,
            max_iter=1000,
            class_weight="balanced",
            random_state=42
        ))
    ])
    pipe_lr.fit(X_train, y_train)
    y_pred_lr = pipe_lr.predict(X_test)
    acc_lr = accuracy_score(y_test, y_pred_lr)
    prec_lr, rec_lr, f1_lr, _ = precision_recall_fscore_support(y_test, y_pred_lr, average="weighted", zero_division=0)
    print(f"  -> Logistic Regression Test Accuracy: {acc_lr:.4f} | Weighted F1: {f1_lr:.4f}")

    # 2. Pipeline B: TF-IDF + LinearSVC
    print("[2/2] Training TF-IDF + Linear SVM (Balanced)...")
    pipe_svm = Pipeline([
        ("tfidf", TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=10000,
            sublinear_tf=True,
            stop_words="english"
        )),
        ("classifier", LinearSVC(
            C=1.0,
            class_weight="balanced",
            random_state=42,
            dual="auto"
        ))
    ])
    pipe_svm.fit(X_train, y_train)
    y_pred_svm = pipe_svm.predict(X_test)
    acc_svm = accuracy_score(y_test, y_pred_svm)
    prec_svm, rec_svm, f1_svm, _ = precision_recall_fscore_support(y_test, y_pred_svm, average="weighted", zero_division=0)
    print(f"  -> Linear SVM Test Accuracy: {acc_svm:.4f} | Weighted F1: {f1_svm:.4f}")

    # Model selection: Select the best model (default to LR if tied for calibrated probabilities)
    if acc_svm > acc_lr:
        selected_name = "LinearSVC"
        selected_pipeline = pipe_svm
        selected_preds = y_pred_svm
        selected_acc = acc_svm
        selected_f1 = f1_svm
    else:
        selected_name = "LogisticRegression"
        selected_pipeline = pipe_lr
        selected_preds = y_pred_lr
        selected_acc = acc_lr
        selected_f1 = f1_lr

    print(f"\nSelected Model: {selected_name} (Acc: {selected_acc:.4f})")

    # Detailed metrics
    macro_p, macro_r, macro_f1, _ = precision_recall_fscore_support(y_test, selected_preds, average="macro", zero_division=0)
    weighted_p, weighted_r, weighted_f1, _ = precision_recall_fscore_support(y_test, selected_preds, average="weighted", zero_division=0)
    cls_report = classification_report(y_test, selected_preds, target_names=classes, output_dict=True, zero_division=0)

    # Save trained pipeline
    model_path = os.path.join(models_dir, "resume_classifier.joblib")
    joblib.dump(selected_pipeline, model_path)
    print(f"Saved trained pipeline to: {model_path}")

    # Save metadata
    metadata = {
        "model_name": selected_name,
        "classes": list(selected_pipeline.classes_),
        "num_classes": len(selected_pipeline.classes_),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "test_accuracy": float(selected_acc),
        "macro_precision": float(macro_p),
        "macro_recall": float(macro_r),
        "macro_f1": float(macro_f1),
        "weighted_precision": float(weighted_p),
        "weighted_recall": float(weighted_r),
        "weighted_f1": float(weighted_f1),
        "comparison": {
            "logistic_regression": {
                "accuracy": float(acc_lr),
                "weighted_f1": float(f1_lr)
            },
            "linear_svm": {
                "accuracy": float(acc_svm),
                "weighted_f1": float(f1_svm)
            }
        },
        "is_synthetic_training": bool(df["is_synthetic"].all()) if "is_synthetic" in df.columns else False,
        "pipeline_components": ["TfidfVectorizer", selected_name]
    }

    metadata_path = os.path.join(models_dir, "model_metadata.json")
    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved model metadata to: {metadata_path}")

    # Save detailed evaluation JSON
    eval_report = {
        "evaluation_summary": metadata,
        "classification_report": cls_report
    }
    eval_path = os.path.join(reports_dir, "evaluation_metrics.json")
    with open(eval_path, "w") as f:
        json.dump(eval_report, f, indent=2)
    print(f"Saved evaluation metrics to: {eval_path}")

    # Generate Confusion Matrix visualization
    cm = confusion_matrix(y_test, selected_preds, labels=classes)
    plt.figure(figsize=(10, 8))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues",
                xticklabels=classes, yticklabels=classes)
    plt.title(f"SkillMatch AI — Confusion Matrix ({selected_name})", fontsize=14)
    plt.xlabel("Predicted Category", fontsize=12)
    plt.ylabel("Actual Category", fontsize=12)
    plt.xticks(rotation=45, ha="right")
    plt.yticks(rotation=0)
    plt.tight_layout()

    cm_path = os.path.join(reports_dir, "confusion_matrix.png")
    plt.savefig(cm_path, dpi=200)
    plt.close()
    print(f"Saved confusion matrix plot to: {cm_path}")

    print("=" * 70)
    print("TRAINING & EVALUATION COMPLETE!")
    print(f"Accuracy: {selected_acc * 100:.2f}% | Macro F1: {macro_f1:.4f}")
    print("=" * 70)
    return metadata


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train resume category classifier.")
    parser.add_argument("--data", type=str, default="data/sample/sample_resumes.csv", help="Path to training CSV")
    parser.add_argument("--models-dir", type=str, default="models", help="Directory to save model artifacts")
    parser.add_argument("--reports-dir", type=str, default="reports", help="Directory to save evaluation reports")
    args = parser.parse_args()

    train_and_evaluate(args.data, args.models_dir, args.reports_dir)
