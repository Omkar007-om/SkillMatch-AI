# SkillMatch AI — Architecture & System Design

## 1. System Overview

SkillMatch AI is an intelligent resume analysis and job matching platform engineered with a service-oriented monorepo architecture. The platform combines supervised natural language processing (NLP), dense neural embeddings (sentence-transformers), and a secure full-stack web application to provide candidate decision support.

```mermaid
flowchart TD
    subgraph Client["Frontend Client (React + Vite + Tailwind)"]
        UI[User Interface Dashboard]
        AuthUI[JWT Auth State]
        UploadUI[PDF Upload Component]
        TrackerUI[Application Tracker & Admin]
    end

    subgraph BackendGateway["Business API Gateway (Node.js + Express)"]
        Router[Express REST Router]
        AuthMid[JWT & RBAC Middleware]
        UploadMid[Multer PDF Storage]
        MLClient[Typed ML Axios Client]
        Mongoose[Mongoose ODM]
    end

    subgraph Database["Persistence Layer (MongoDB)"]
        Users[(Users)]
        Resumes[(Resumes)]
        Jobs[(Job Postings)]
        Applications[(Applications)]
        SavedJobs[(Saved Jobs)]
    end

    subgraph MLService["Machine Learning Engine (FastAPI)"]
        FastAPIApp[FastAPI REST API]
        PyMuPDF[PyMuPDF Text Extraction]
        SkillExt[Boundary-Aware Skill Taxonomy]
        Classifier[TF-IDF + Logistic Regression / SVM]
        Matcher[SentenceTransformer all-MiniLM-L6-v2]
        Recommender[Learning Roadmap Engine]
    end

    UI -->|HTTPS REST Requests| Router
    UploadUI -->|Multipart PDF Stream| UploadMid
    UploadMid -->|Isolated Private Storage| BackendGateway
    Router --> AuthMid
    AuthMid --> Mongoose
    Mongoose --> Database
    Router --> MLClient
    MLClient -->|Internal HTTP| FastAPIApp
    FastAPIApp --> PyMuPDF
    FastAPIApp --> SkillExt
    FastAPIApp --> Classifier
    FastAPIApp --> Matcher
    FastAPIApp --> Recommender
```

---

## 2. Component Breakdown

### 2.1 Frontend Client (`/frontend`)
- **Framework**: React 18 with TypeScript and Vite bundler.
- **Styling**: Tailwind CSS with responsive typography, accessible color contrasts, and subtle SaaS aesthetics.
- **State & Routing**: React Context API (`AuthContext`), React Router DOM 7 with declarative protected routes.
- **Visual Analytics**: Recharts for application status pipelines and admin category distributions.
- **Forms & Validation**: React Hook Form with Zod schema validation.

### 2.2 Business API Backend (`/backend`)
- **Runtime**: Node.js 22 with Express and TypeScript.
- **Authentication**: Stateless JSON Web Tokens (JWT) signed with HMAC-SHA256, salted bcrypt password hashing.
- **Persistence**: MongoDB 7.0 via Mongoose ODM with indexed compound constraints.
- **Security Middleware**:
  - `helmet`: Security response headers.
  - `cors`: Restricted cross-origin resource sharing.
  - `express-rate-limit`: IP-based throttling for authentication and analysis endpoints.
  - `multer`: PDF MIME-type verification, 5 MB file size boundary, UUID filename randomization.

### 2.3 Machine Learning Microservice (`/ml-service`)
- **Runtime**: Python 3.11+ / 3.14 with FastAPI and Uvicorn.
- **Document Ingestion**: PyMuPDF (`fitz`) for low-overhead text stream parsing.
- **Skill Extraction**: Boundary-aware regex taxonomy preventing substring false positives (e.g., distinguishing "Go" and "C" from common prose).
- **Supervised Classifier**: Scikit-Learn TF-IDF vectorizer + Logistic Regression with balanced class weights for role categorization.
- **Dense Semantic Matching**: `sentence-transformers/all-MiniLM-L6-v2` 384-dimensional embedding model with an in-memory hash cache.
- **Baseline Engine**: Scikit-Learn TF-IDF Cosine Similarity engine for comparative evaluation.

---

## 3. End-to-End Data Flow

### 3.1 Resume Ingestion and Analysis Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate
    participant Front as Frontend (React)
    participant Back as Backend (Express)
    participant ML as ML Service (FastAPI)
    participant DB as MongoDB

    User->>Front: Uploads resume.pdf
    Front->>Back: POST /api/resumes/upload (Multipart)
    Back->>Back: Validate MIME, size <= 5MB, assign UUID filename
    Back->>DB: Query active job postings
    DB-->>Back: Return candidate jobs
    Back->>ML: POST /analyze-resume (PDF Stream + Jobs JSON)
    ML->>ML: PyMuPDF extracts text
    ML->>ML: SkillExtractor finds skills & snippets
    ML->>ML: Classifier predicts category & confidence
    ML->>ML: SentenceTransformer computes cosine similarity
    ML->>ML: Recommender generates skill gap roadmap
    ML-->>Back: Returns parsed text, role, ranked jobs, roadmap
    Back->>DB: Save Resume document & analysis summary
    DB-->>Back: Confirmed
    Back-->>Front: 201 Created + Analysis JSON
    Front-->>User: Displays predicted role, skills, and ranked matches
```

---

## 4. Architectural Trade-offs & Design Decisions

| Decision | Selected Approach | Alternative Considered | Rationale |
| :--- | :--- | :--- | :--- |
| **Microservice Boundary** | Dedicated Python FastAPI service for ML, Node.js for Business Logic | Monolithic Python backend | Clean separation of compute-intensive scientific libraries from I/O-heavy web sessions and user management. |
| **Classifier Model** | TF-IDF + Logistic Regression (Balanced) | Fine-tuned BERT / Large LLM | Instant inference (<10ms), CPU-friendly deployment, highly calibrated probabilities, and zero external API dependencies. |
| **Semantic Matching** | MiniLM-L6-v2 (384-dim) + Skill Overlap Heuristic | Pure keyword matching (BM25) | Dense embeddings capture semantic synonyms (e.g., "distributed systems" ~ "cloud architecture") while skill overlap preserves hard requirements. |
| **Model Serving** | Singleton in-memory model loaded at startup | Model loaded per request | Avoids multi-second initialization latency on inference calls. |
| **Embeddings Cache** | In-memory hash map keyed by SHA-256 of job description | External Vector Database (Pinecone / Milvus) | Optimal for small-to-medium job pools without incurring infrastructure complexity and licensing costs. |
