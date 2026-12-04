# SkillMatch AI — Technical Interview Preparation Guide

This document prepares engineering and machine learning candidates to articulate the technical architecture, mathematical choices, and trade-offs of SkillMatch AI during technical interviews.

---

## 1. System Architecture & Engineering Trade-offs

### Q: Why separate the system into Node.js Express and Python FastAPI instead of a single backend?
**Answer**:
- **Separation of Concerns**: Python is the premier runtime for machine learning, scientific computing (NumPy, PyTorch, Scikit-Learn), and document parsing (PyMuPDF). However, Node.js excels at asynchronous I/O, concurrent HTTP session handling, and document-database integration with TypeScript type safety.
- **Resource Scaling**: The ML microservice is CPU/GPU intensive and memory-heavy (SentenceTransformer neural weights ~90 MB in RAM), whereas the Express gateway is lightweight and I/O-bound. Separating them allows independent autoscaling (e.g., scaling Express pods based on request volume while scaling FastAPI pods based on inference CPU load).
- **Failure Isolation**: An unhandled exception or memory spike during heavy PDF parsing in Python does not terminate user sessions or application tracking in the Node.js API.

---

## 2. Machine Learning & Natural Language Processing

### Q: Explain the difference between TF-IDF and Sentence Transformers in this application.
**Answer**:
- **TF-IDF (Sparse Vectorization)**:
  - Measures Term Frequency weighted by Inverse Document Frequency across unigrams and bigrams.
  - Represents text as a high-dimensional sparse vector (e.g., 10,000 dimensions).
  - Excellent for domain classification because specific technical keywords (e.g., "Kubernetes", "PostgreSQL", "PyTorch") are strong discriminatory signals.
  - *Limitation*: Cannot recognize semantic synonyms (e.g., "front-end engineer" vs "UI specialist").
- **Sentence Transformers (Dense Embeddings)**:
  - Uses a pretrained transformer (`all-MiniLM-L6-v2`) fine-tuned with contrastive loss to produce a compact 384-dimensional continuous vector.
  - Maps sentences to a semantic vector space where semantically similar phrases are close together regardless of exact token overlap.
  - *Limitation*: Slower inference than sparse dot products and requires neural weights.

### Q: Why combine Semantic Similarity and Skill Overlap in the final ranking score?
**Answer**:
- A purely semantic match might score high if a resume describes "cloud distributed architectures", yet the candidate might completely lack a hard required skill like "PostgreSQL".
- Conversely, a pure keyword search suffers from the "vocabulary mismatch problem" and keyword stuffing.
- SkillMatch AI uses a linear hybrid formulation:
  $$\text{Final Score} = 0.6 \times \text{Sim}_{\text{semantic}} + 0.4 \times \text{Sim}_{\text{skill}}$$
  This ensures that candidates who both conceptually match the role and possess the required technical skills rank at the top.

### Q: Why choose Logistic Regression over Linear SVM?
**Answer**:
- Both models achieved identical accuracy on linear boundary separations.
- However, Logistic Regression minimizes log-loss (cross-entropy), producing calibrated posterior probabilities ($P(y|x)$ via the sigmoid/softmax function). Linear SVM minimizes hinge loss, producing an uncalibrated geometric distance from the hyperplane.
- For a decision-support UI where candidates need to see relative confidence distributions across multiple roles, calibrated probabilities from Logistic Regression provide transparent interpretability.

---

## 3. Evaluation & Information Retrieval

### Q: What is NDCG@5 and why is it superior to Precision@5 for ranking?
**Answer**:
- **Precision@5** treats relevance as binary and ignores ranking order within the top 5.
- **NDCG (Normalized Discounted Cumulative Gain)** accounts for graded relevance (0 = irrelevant, 1 = partially relevant, 2 = highly relevant) and discounts the score logarithmically based on rank position:
  $$\text{DCG}@K = \sum_{i=1}^{K} \frac{2^{r_i} - 1}{\log_2(i + 1)}$$
  $$\text{NDCG}@K = \frac{\text{DCG}@K}{\text{IDCG}@K}$$
- NDCG penalizes the engine if a highly relevant job is ranked 4th instead of 1st, rewarding systems that surface the best opportunities at the very top of the list.

### Q: How did you prevent data leakage during classifier training?
**Answer**:
1. **Deduplication before splitting**: Duplicate or near-identical resumes across candidates were identified via text hashing and deduplicated prior to train/test partitioning.
2. **Strict Vectorizer Fitting**: `TfidfVectorizer.fit()` was called strictly on `X_train`. The test set `X_test` was only transformed.
3. **Stratified Split**: Maintained balanced class representations across both partitions.

---

## 4. Security & Engineering Best Practices

### Q: How are uploaded PDF resumes protected against attack vectors?
**Answer**:
1. **MIME Verification & Magic Numbers**: Checked via Multer and PyMuPDF file headers.
2. **Path Traversal Defense**: Files are never stored using user-provided filenames; they are assigned randomized UUIDv4 identifiers.
3. **Access Isolation**: Stored in a private directory inaccessible from public web roots.
4. **Physical Purging**: Hard deletion from disk when a user deletes a resume record.
5. **No Third-Party AI Exposure**: Resumes are parsed and embedded locally on customer hardware, preventing data leaks to commercial LLM APIs.
