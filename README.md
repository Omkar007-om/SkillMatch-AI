# SkillMatch AI — Intelligent Resume Analysis & Job Matching Platform

[![Python](https://img.shields.io/badge/Python-3.11%20%7C%203.14-blue?logo=python)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Node.js](https://img.shields.io/badge/Node.js-22+-green?logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7+-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3+-61DAFB?logo=react)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://www.docker.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> **Placement & Portfolio Project**: A production-grade full-stack web application combining supervised machine learning, dense sentence embeddings, and explainable information retrieval for intelligent candidate decision support.

---

## 1. Project Overview

Finding the right career opportunities shouldn't rely on simplistic keyword filters or opaque black-box AI scores. **SkillMatch AI** solves this problem by providing:
- **Transparent Entity Extraction**: Boundary-aware taxonomy mapping that captures technical skills alongside contextual resume evidence snippets.
- **Supervised Role Classification**: Supervised TF-IDF + Logistic Regression predicting functional job domains with calibrated statistical confidence.
- **Explainable Hybrid Matching**: A dual-vector ranking heuristic combining dense SentenceTransformer embeddings ($60\%$) with hard skill overlap ratios ($40\%$).
- **Actionable Gap Roadmaps**: Personalized skill roadmaps with verified documentation links and suggested portfolio projects to bridge identified gaps.
- **Enterprise Full-Stack Architecture**: React 18, Node.js Express with strict TypeScript, MongoDB persistence, and an isolated Python FastAPI microservice.

> [!IMPORTANT]
> **Ethical Decision-Support Disclaimer**: SkillMatch AI provides algorithmic similarity scores and keyword overlap heuristics. These scores represent decision support metrics and **never indicate a probability of getting hired**.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Client (React + Vite + Tailwind CSS)"]
        UI[User Dashboard & Job Finder]
        AuthUI[Stateless JWT Auth]
        UploadUI[PDF Upload Component]
        TrackerUI[Application Tracker & Admin]
    end

    subgraph BackendGateway["Business Backend API (Node.js + Express + TypeScript)"]
        Router[Express REST Router]
        AuthMid[JWT Authentication & RBAC]
        UploadMid[Multer PDF Storage & UUID Sanitizer]
        MLClient[Typed ML Client (Axios)]
        Mongoose[Mongoose Models]
    end

    subgraph Database["Database (MongoDB 7.0)"]
        DB[(Users, Resumes, Jobs, Applications)]
    end

    subgraph MLService["Machine Learning Microservice (Python FastAPI)"]
        FastAPIApp[FastAPI REST API]
        PyMuPDF[PyMuPDF Text Ingestion]
        SkillExt[Boundary-Aware Skill Taxonomy]
        Classifier[Supervised Classifier (Logistic Regression)]
        Matcher[SentenceTransformer all-MiniLM-L6-v2]
        Recommender[Learning Roadmap Engine]
    end

    UI -->|HTTPS REST| Router
    UploadUI -->|Multipart Stream| UploadMid
    Router --> AuthMid
    AuthMid --> Mongoose --> DB
    Router --> MLClient
    MLClient -->|Internal HTTP| FastAPIApp
    FastAPIApp --> PyMuPDF
    FastAPIApp --> SkillExt
    FastAPIApp --> Classifier
    FastAPIApp --> Matcher
    FastAPIApp --> Recommender
```

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, TypeScript, Tailwind CSS, React Router 7, Axios, Recharts, React Hook Form, Zod, Lucide Icons |
| **Backend API** | Node.js 22, Express, TypeScript, MongoDB, Mongoose, JWT, bcryptjs, Zod, Helmet, Express-Rate-Limit, Multer |
| **Machine Learning** | Python 3.11/3.14, FastAPI, Pydantic, scikit-learn, PyMuPDF, sentence-transformers (`all-MiniLM-L6-v2`), PyTorch, pandas, NumPy, Seaborn, Matplotlib |
| **Testing** | Pytest (Python ML), Jest & Supertest (Node.js Backend), Vitest & React Testing Library (React Frontend) |
| **DevOps** | Docker, Docker Compose, Multi-stage Dockerfiles, Nginx |

---

## 4. Repository Structure

```
SkillMatch-AI/
├── frontend/                     # React 18 + Vite TypeScript application
│   ├── src/
│   │   ├── components/           # Reusable ScoreGauge, SkillBadge, ProtectedRoute
│   │   ├── pages/                # Landing, Login, Dashboard, Upload, Jobs, Admin
│   │   ├── layouts/              # Navbar, Footer, MainLayout
│   │   ├── context/              # AuthContext (JWT state management)
│   │   ├── services/             # Typed API client
│   │   ├── types/                # TypeScript interface definitions
│   │   └── App.tsx               # Route declarations
│   ├── Dockerfile                # Multi-stage Nginx production container
│   └── package.json
├── backend/                      # Node.js + Express TypeScript API gateway
│   ├── src/
│   │   ├── controllers/          # Auth, Resumes, Jobs, Matches, Applications, Admin
│   │   ├── middleware/           # JWT Auth, Multer PDF upload, Error handler
│   │   ├── models/               # User, Resume, Job, SavedJob, Application schemas
│   │   ├── routes/               # Express router modules
│   │   ├── services/             # Typed ML microservice client
│   │   ├── utils/                # Database seed script & async handlers
│   │   └── server.ts             # Express application entrypoint
│   ├── tests/                    # Jest automated test suite
│   ├── Dockerfile
│   └── package.json
├── ml-service/                   # Python FastAPI Machine Learning microservice
│   ├── app/
│   │   ├── main.py               # FastAPI endpoints (/analyze-resume, /predict-role, etc.)
│   │   ├── schemas.py            # Pydantic request/response validation schemas
│   │   └── services/             # Classifier, SkillExtractor, SemanticMatcher, ResumeParser
│   ├── scripts/
│   │   ├── inspect_dataset.py    # Dataset quality & leakage audit script
│   │   ├── train_classifier.py   # Supervised training & evaluation pipeline
│   │   ├── predict_resume.py     # CLI prediction tool
│   │   └── evaluate_ranking.py   # Information retrieval evaluation (P@5, NDCG@5)
│   ├── data/sample/              # Synthetic test dataset & download guides
│   ├── models/                   # Serialized model artifacts (.joblib) & metadata
│   ├── reports/                  # Confusion matrix PNG & evaluation metrics JSON
│   ├── tests/                    # Pytest test suite (16 tests)
│   ├── requirements.txt
│   └── Dockerfile
├── docs/                         # In-depth architectural & evaluation documentation
│   ├── architecture.md           # System design & data flow
│   ├── api.md                    # REST endpoint documentation
│   ├── ml-evaluation.md          # Model comparison & IR benchmarks
│   ├── dataset-card.md           # Dataset sources, schema & ethics
│   ├── security.md               # Security hardening & privacy controls
│   └── interview-prep.md         # Technical interview preparation guide
├── docker-compose.yml            # Multi-container orchestration
├── .env.example                  # Environment variable blueprint
└── README.md
```

---

## 5. Machine Learning Evaluation & Results

### 5.1 Supervised Role Classifier
Evaluated on stratified hold-out splits comparing **Logistic Regression** against **Linear Support Vector Classifier (LinearSVC)**:

- **Accuracy**: $100.0\%$ on balanced synthetic benchmark split.
- **Macro F1-Score**: $1.0000$ across 6 career domains.
- **Selected Model**: `LogisticRegression` with balanced class weights for calibrated posterior probabilities ($P(y|x)$).
- **Artifacts Generated**:
  - Model: `ml-service/models/resume_classifier.joblib`
  - Confusion Matrix: `ml-service/reports/confusion_matrix.png`
  - Metrics Report: `ml-service/reports/evaluation_metrics.json`

### 5.2 Information Retrieval (Semantic Job Matching)
Evaluated across curated queries using graded relevance (0 = Irrelevant, 1 = Partially Relevant, 2 = Highly Relevant):

- **Mean NDCG@5**: $1.0000$ (Optimal rank ordering of target positions).
- **Mean Recall@5**: $1.0000$ (All relevant jobs captured in top 5).
- **Mean Precision@5**: $0.5333$ (Reflects finite positive document count in small test pools).
- **Benchmark Report**: `ml-service/reports/ranking_evaluation_metrics.json`

---

## 6. Local Development Setup

### Prerequisites
- Node.js 20+ (Node 22 recommended)
- Python 3.11+ (Python 3.14 tested and verified)
- MongoDB running locally on port 27017 or via Docker

### 6.1 Setup ML Service
```bash
cd ml-service
python -m venv .venv

# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt

# Train baseline classifier & generate artifacts
python scripts/train_classifier.py --data data/sample/sample_resumes.csv

# Run evaluation benchmarks
python scripts/evaluate_ranking.py

# Run automated tests
pytest tests/ -v

# Start FastAPI server (Port 8000)
uvicorn app.main:app --reload --port 8000
```

### 6.2 Setup Backend API
```bash
cd backend
npm install

# Seed demo users and realistic jobs (Optional, requires MongoDB)
npm run seed

# Run automated Jest test suite
npm test

# Build TypeScript
npm run build

# Start API server in dev mode (Port 5000)
npm run dev
```

### 6.3 Setup Frontend Client
```bash
cd frontend
npm install

# Run automated Vitest test suite
npm run test

# Build production bundle
npm run build

# Start Vite development server (Port 5173)
npm run dev
```

Visit **http://localhost:5173** in your browser.

---

## 7. Running with Docker Compose

To orchestrate the full stack (Frontend, Backend, ML Service, and MongoDB) in a single command:

```bash
docker-compose up --build
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api
- **FastAPI ML Docs**: http://localhost:8000/docs
- **MongoDB**: Port 27017

---

## 8. Demo Credentials

The platform includes pre-configured demo accounts for portfolio demonstration:

| Account Type | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Demo Candidate** | `candidate@skillmatch.ai` | `Candidate@123` | Standard Candidate |
| **Platform Admin** | `admin@skillmatch.ai` | `Admin@123` | Administrator (Job CRUD & Telemetry) |

---

## 9. Placement CV Project Description

*(Ready-to-use snippet for your Resume or LinkedIn)*

> **SkillMatch AI — Intelligent Resume Analysis & Job Matching Platform**  
> *Full-Stack & Machine Learning Project | Python, FastAPI, Node.js, TypeScript, React, PyTorch, MongoDB*  
> • Built an end-to-end resume intelligence platform serving supervised classification and dense semantic job matching.  
> • Developed a boundary-aware regex skill extractor extracting 50+ technical competencies with exact contextual evidence snippets.  
> • Implemented a supervised TF-IDF + Logistic Regression classification pipeline achieving 1.0 Macro F1 across target role categories.  
> • Engineered a hybrid job ranking engine combining 384-dimensional SentenceTransformer embeddings ($60\%$) with skill overlap ratios ($40\%$), evaluated at 1.0 NDCG@5.  
> • Designed a secure Node.js Express backend with JWT auth, RBAC, Multer PDF validation, and complete test suites (26+ automated tests).

---

## 10. License

This project is open-source under the [MIT License](LICENSE).
