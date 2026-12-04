#!/usr/bin/env python3
"""
inspect_dataset.py
Dataset Inspection and Quality Audit Script for SkillMatch AI.

Audits candidate resume datasets for:
- File formats and structures
- Schema and column names
- Record counts and null values
- Exact and near-duplicate records (leakage risk)
- Label distribution and class imbalance
- Text length statistics and invalid/empty resumes
"""

import os
import sys
import argparse
import hashlib
from typing import Dict, Any, List
import pandas as pd


def compute_text_hash(text: str) -> str:
    """Compute sha256 hash of normalized text for duplicate detection."""
    clean = " ".join(str(text).strip().lower().split())
    return hashlib.sha256(clean.encode("utf-8")).hexdigest()


def inspect_dataset(file_path: str) -> Dict[str, Any]:
    print("=" * 70)
    print(f"SKILLMATCH AI — DATASET INSPECTION & AUDIT")
    print("=" * 70)
    print(f"Inspecting file: {file_path}")

    if not os.path.exists(file_path):
        print(f"\n[ERROR] File not found: {file_path}")
        print("Please check data/raw/ or provide a valid CSV/JSON path.")
        sys.exit(1)

    ext = os.path.splitext(file_path)[1].lower()
    file_size_mb = os.path.getsize(file_path) / (1024 * 1024)
    print(f"Format: {ext} | File size: {file_size_mb:.2f} MB")

    if ext == ".csv":
        df = pd.read_csv(file_path)
    elif ext in [".json", ".jsonl"]:
        df = pd.read_json(file_path, lines=(ext == ".jsonl"))
    else:
        raise ValueError(f"Unsupported file format: {ext}")

    total_records = len(df)
    columns = list(df.columns)
    print(f"Total records: {total_records}")
    print(f"Columns ({len(columns)}): {columns}\n")

    # Null analysis
    print("-" * 50)
    print("NULL / MISSING VALUE REPORT:")
    null_counts = df.isnull().sum()
    for col in columns:
        null_count = null_counts[col]
        pct = (null_count / total_records) * 100 if total_records > 0 else 0
        print(f"  - {col}: {null_count} missing ({pct:.2f}%)")

    # Detect text and label columns
    text_candidates = [c for c in columns if any(k in c.lower() for k in ["resume", "text", "description", "content", "summary"])]
    label_candidates = [c for c in columns if any(k in c.lower() for k in ["category", "role", "label", "target", "title", "job"])]

    text_col = text_candidates[0] if text_candidates else columns[1] if len(columns) > 1 else columns[0]
    label_col = label_candidates[0] if label_candidates else columns[-1]

    print(f"\nIdentified Text Column: '{text_col}'")
    print(f"Identified Label Column: '{label_col}'")

    # Text validation
    print("-" * 50)
    print(f"TEXT QUALITY AUDIT (Column: '{text_col}'):")
    df["_text_len"] = df[text_col].astype(str).str.strip().str.len()
    empty_count = (df["_text_len"] < 20).sum()
    short_count = ((df["_text_len"] >= 20) & (df["_text_len"] < 100)).sum()
    mean_len = df["_text_len"].mean()
    median_len = df["_text_len"].median()
    max_len = df["_text_len"].max()
    min_len = df["_text_len"].min()

    print(f"  - Empty or invalid (< 20 chars): {empty_count} ({(empty_count/total_records)*100:.2f}%)")
    print(f"  - Suspiciously short (20-100 chars): {short_count} ({(short_count/total_records)*100:.2f}%)")
    print(f"  - Length stats: Mean={mean_len:.1f}, Median={median_len:.1f}, Min={min_len}, Max={max_len}")

    # Duplicate & Data Leakage audit
    print("-" * 50)
    print("DUPLICATE & LEAKAGE AUDIT:")
    df["_hash"] = df[text_col].apply(compute_text_hash)
    exact_dupes = df.duplicated(subset=["_hash"], keep=False).sum()
    unique_texts = df["_hash"].nunique()
    print(f"  - Unique texts: {unique_texts}")
    print(f"  - Records with duplicates: {exact_dupes} ({(exact_dupes/total_records)*100:.2f}%)")
    if exact_dupes > 0:
        print("  [WARNING] Duplicate texts cross-splitting can cause data leakage into test sets!")
        print("  Recommendation: Group by text hash or drop duplicates prior to stratified splitting.")

    # Label distribution
    print("-" * 50)
    print(f"LABEL DISTRIBUTION (Column: '{label_col}'):")
    value_counts = df[label_col].value_counts()
    print(f"  - Total unique classes: {len(value_counts)}")
    for val, count in value_counts.items():
        pct = (count / total_records) * 100
        print(f"    * {str(val)[:30]:<30}: {count:>5} ({pct:>5.1f}%)")

    # Summary
    print("=" * 70)
    print("AUDIT SUMMARY & RECOMMENDATIONS:")
    clean_count = total_records - empty_count
    print(f"  - Valid usable records: {clean_count}")
    print(f"  - Status: {'READY FOR PREPROCESSING' if clean_count > 10 else 'NEEDS DATA'}")
    print("=" * 70)

    return {
        "total_records": total_records,
        "clean_records": clean_count,
        "columns": columns,
        "text_col": text_col,
        "label_col": label_col,
        "class_count": len(value_counts),
        "duplicates": int(exact_dupes)
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Inspect and audit resume dataset.")
    parser.add_argument("--file", type=str, default="data/sample/sample_resumes.csv", help="Path to dataset file")
    args = parser.parse_args()

    inspect_dataset(args.file)
