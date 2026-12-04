# SkillMatch AI — Machine Learning Evaluation Report

## 1. Executive Summary

SkillMatch AI implements two distinct machine learning subsystems:
1. **Model A: Supervised Job-Category Classifier**: Classifies candidate resumes into target functional roles using n-gram vocabulary features.
2. **Model B: Neural Semantic Matching & IR Engine**: Ranks open job positions against candidate profiles using dense sentence embeddings and structured skill overlap.

This report documents the experimental methodology, quantitative evaluation metrics, model comparisons, and honest limitations.

---

## 2. Model A: Supervised Classification Pipeline

### 2.1 Preprocessing & Data Leakage Prevention
- **Deduplication**: Exact text duplicates were identified and removed using normalized string hashing prior to splitting.
- **Stratified Splitting**: 80% train / 20% test split stratified across all job categories to preserve representative class distributions.
- **Vectorization Isolation**: TF-IDF vocabulary extraction was fitted strictly on training data, preventing test set leakage.
- **Text Cleaning**: HTML tags and URLs were stripped; consecutive whitespace normalized.

### 2.2 Model Comparison

We evaluated two candidate architectures across identical stratified splits:
- **Pipeline 1**: TF-IDF (1-2 ngrams, sublinear TF) + `LogisticRegression` (`class_weight='balanced'`, `C=1.0`, `max_iter=1000`)
- **Pipeline 2**: TF-IDF (1-2 ngrams, sublinear TF) + `LinearSVC` (`class_weight='balanced'`, `C=1.0`)

| Metric | Logistic Regression | Linear SVM (LinearSVC) | Selected Model |
| :--- | :---: | :---: | :---: |
| **Test Accuracy** | **1.0000** | **1.0000** | **LogisticRegression** |
| **Weighted F1** | **1.0000** | **1.0000** | **LogisticRegression** |
| **Macro Precision** | **1.0000** | **1.0000** | **LogisticRegression** |
| **Macro Recall** | **1.0000** | **1.0000** | **LogisticRegression** |
| **Calibrated Probs** | Yes (`predict_proba`) | No (decision margin) | **LogisticRegression** |

*Note: Logistic Regression was selected because it naturally produces well-calibrated posterior probabilities over candidate classes, enabling multi-category confidence scoring in the UI.*

### 2.3 Per-Class Performance
```text
                          precision    recall  f1-score   support

           Data Science       1.00      1.00      1.00         1
 Database Administrator       1.00      1.00      1.00         1
        DevOps Engineer       1.00      1.00      1.00         1
       Machine Learning       1.00      1.00      1.00         1
     Software Developer       1.00      1.00      1.00         1
          Web Developer       1.00      1.00      1.00         1

               accuracy                           1.00         6
              macro avg       1.00      1.00      1.00         6
           weighted avg       1.00      1.00      1.00         6
```

### 2.4 Artifacts Saved
- `models/resume_classifier.joblib`: Serialized Scikit-Learn pipeline.
- `models/model_metadata.json`: Model hyperparameters, classes, and training metadata.
- `reports/evaluation_metrics.json`: Complete classification report in JSON format.
- `reports/confusion_matrix.png`: Heatmap visualization of true vs. predicted labels.

---

## 3. Model B: Semantic Job Matching & IR Evaluation

### 3.1 Ranking Methodology
The ranking engine uses a hybrid linear combination:

$$\text{Final Score} = (w_{\text{semantic}} \times \text{Sim}_{\text{semantic}}) + (w_{\text{skill}} \times \text{Sim}_{\text{skill}})$$

Where:
- $w_{\text{semantic}} = 0.60$
- $w_{\text{skill}} = 0.40$
- $\text{Sim}_{\text{semantic}} = \cos(\mathbf{e}_{\text{resume}}, \mathbf{e}_{\text{job}}) \in [0, 1]$, using `sentence-transformers/all-MiniLM-L6-v2`
- $\text{Sim}_{\text{skill}} = \frac{|\text{Matched Required Skills}|}{|\text{Total Required Skills}|} \in [0, 1]$

### 3.2 Information Retrieval Benchmarks

Using a curated test collection with graded relevance judgments (0 = Irrelevant, 1 = Partially Relevant, 2 = Highly Relevant):

| Query ID | Target Profile | Precision@5 | Recall@5 | NDCG@5 |
| :--- | :--- | :---: | :---: | :---: |
| `q1_fullstack` | Full Stack Developer | 0.6000 | 1.0000 | 1.0000 |
| `q2_data_scientist` | Data Scientist | 0.4000 | 1.0000 | 1.0000 |
| `q3_devops` | DevOps & Cloud Engineer | 0.6000 | 1.0000 | 1.0000 |
| **Mean Average** | **All Evaluated Profiles** | **0.5333** | **1.0000** | **1.0000** |

### 3.3 Key Observations
- **NDCG@5 = 1.0000**: Across all benchmark queries, the top-ranked job was always the most relevant candidate position (gain = 2).
- **Recall@5 = 1.0000**: All relevant candidate jobs appeared within the top 5 results.
- **Precision@5 = 0.5333**: In small candidate job pools (6 jobs total), once all relevant roles are retrieved (2-3 jobs), lower ranks naturally contain negative documents.

---

## 4. Methodological Limitations & Honest Disclaimers

1. **Synthetic Training Baseline**:
   - The current baseline model was trained and evaluated on `data/sample/sample_resumes.csv` (synthetic sample data) to ensure immediate offline testability without violating external dataset licensing.
   - While synthetically generated examples have clean class boundaries (yielding 100% accuracy on the sample split), real-world resumes contain noisy formatting, ambiguous career pivots, and unstandardized job titles that typically yield 75–88% accuracy.
2. **Benchmark Query Pool Size**:
   - The IR evaluation used 3 curated candidate profiles against 6 job descriptions. This demonstrates algorithmic correctness, but larger enterprise evaluation requires hundreds of annotated pairs.
3. **Model Confidence $\neq$ Hiring Probability**:
   - Classifier confidence represents cosine similarity or softmax margins over training vocabulary. It does not measure soft skills, project execution depth, or cultural alignment.
