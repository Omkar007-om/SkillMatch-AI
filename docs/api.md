# SkillMatch AI — Complete API Reference

All requests to protected endpoints require an `Authorization: Bearer <JWT>` header.

---

## 1. Authentication Endpoints

### `POST /api/auth/register`
Creates a candidate or admin user account.
- **Request Body**:
  ```json
  {
    "name": "Alex Mercer",
    "email": "alex@example.com",
    "password": "Password123",
    "role": "user"
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "message": "User registered successfully",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "67a78f...",
      "name": "Alex Mercer",
      "email": "alex@example.com",
      "role": "user",
      "profile": {}
    }
  }
  ```

### `POST /api/auth/login`
Authenticates user credentials.
- **Request Body**:
  ```json
  {
    "email": "alex@example.com",
    "password": "Password123"
  }
  ```
- **Response (200 OK)**: Returns JWT token and sanitized user profile.

### `GET /api/auth/me`
Retrieves authenticated candidate profile.
- **Headers**: `Authorization: Bearer <token>`
- **Response (200 OK)**: Returns profile information.

---

## 2. Resume Management & Analysis Endpoints

### `POST /api/resumes/upload`
Uploads a candidate PDF resume, validates format, stores document securely, and executes initial ML extraction.
- **Content-Type**: `multipart/form-data`
- **Form Key**: `resume` (PDF file, max 5 MB)
- **Response (201 Created)**:
  ```json
  {
    "message": "Resume uploaded and analyzed successfully",
    "resume": {
      "_id": "67a80b...",
      "originalFileName": "Alex_Mercer_Resume.pdf",
      "analysisSummary": {
        "predictedCategory": "Software Developer",
        "modelConfidence": 0.942,
        "detectedSkills": [
          {
            "canonical": "TypeScript",
            "category": "Programming Languages",
            "evidence": "...proficient in TypeScript, React, Node.js..."
          }
        ]
      }
    }
  }
  ```

### `GET /api/resumes`
Lists all resumes owned by the authenticated candidate.

### `GET /api/resumes/:id`
Retrieves a specific resume. Enforces ownership check (403 if requested by non-owner candidate).

### `DELETE /api/resumes/:id`
Removes resume record from MongoDB and physically deletes stored file from disk to prevent data leakage.

### `POST /api/resumes/:id/analyze`
Re-runs ML analysis against active jobs and latest models.

---

## 3. Job Listings Endpoints

### `GET /api/jobs`
Lists active jobs with optional filtering, search, and pagination.
- **Query Parameters**:
  - `page` (default: 1)
  - `limit` (default: 10, max: 50)
  - `search` (keyword)
  - `category` (e.g. `Software Developer`)
  - `experienceLevel` (`Entry`, `Mid`, `Senior`, `Lead`)
  - `isRemote` (`true` / `false`)
- **Response (200 OK)**:
  ```json
  {
    "jobs": [...],
    "pagination": { "total": 24, "page": 1, "limit": 10, "totalPages": 3 }
  }
  ```

### `POST /api/jobs` *(Admin Only)*
Creates a new job listing.
- **Headers**: Admin JWT required
- **Request Body**:
  ```json
  {
    "title": "Senior Backend Engineer",
    "company": "Nexus Cloud Labs",
    "location": "Remote",
    "isRemote": true,
    "description": "Architect distributed microservices...",
    "requiredSkills": ["TypeScript", "Node.js", "PostgreSQL"],
    "category": "Software Developer",
    "experienceLevel": "Senior",
    "employmentType": "Full-time"
  }
  ```

---

## 4. Matching & Scoring Endpoints

### `POST /api/matches`
Computes hybrid ranking score for a candidate's resume across available jobs.
- **Request Body**:
  ```json
  {
    "resumeId": "67a80b...",
    "topK": 10,
    "semanticWeight": 0.6,
    "skillWeight": 0.4
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "ranked_jobs": [
      {
        "job_id": "67a7...",
        "title": "Senior Full Stack Developer",
        "company": "Nexus Cloud Labs",
        "final_score": 88.5,
        "component_scores": {
          "semantic_similarity": 0.852,
          "semantic_similarity_percentage": 85.2,
          "skills_overlap_ratio": 0.933,
          "skills_overlap_percentage": 93.3,
          "weights": { "semantic": 0.6, "skill": 0.4 }
        },
        "matched_skills": ["TypeScript", "React", "Node.js", "PostgreSQL"],
        "missing_skills": ["AWS"],
        "model_used": "sentence-transformers/all-MiniLM-L6-v2",
        "score_disclaimer": "Rankings reflect algorithmic semantic and skills overlap heuristics, NOT hiring probabilities."
      }
    ],
    "total_evaluated": 12
  }
  ```

---

## 5. Application Tracker Endpoints

### `GET /api/applications`
Lists tracked applications for current candidate.

### `POST /api/applications`
Submits new application tracking entry.
- **Request Body**:
  ```json
  {
    "jobId": "67a7...",
    "status": "Applied",
    "notes": "Submitted application via referral."
  }
  ```

### `PATCH /api/applications/:id`
Updates application status (`Applied`, `Interviewing`, `Offer`, `Rejected`, `Withdrawn`) or notes.

---

## 6. Python FastAPI ML Service Endpoints (Port 8000)

| Endpoint | Method | Input | Output |
| :--- | :--- | :--- | :--- |
| `/health` | `GET` | None | Model readiness, class distribution, active embedding model |
| `/metrics` | `GET` | None | Evaluation metrics, classification report, IR benchmarks |
| `/predict-role` | `POST` | `{"text": "..."}` | Predicted category, calibrated confidence, top 5 candidate roles |
| `/extract-skills`| `POST` | `{"text": "..."}` | Canonical skills, category labels, evidence snippets |
| `/match-jobs` | `POST` | `resume_text`, `jobs`, weights | Hybrid ranked job array with score breakdown |
| `/analyze-resume`| `POST` | PDF file or text, jobs list | Combined end-to-end analysis & personalized roadmap |
