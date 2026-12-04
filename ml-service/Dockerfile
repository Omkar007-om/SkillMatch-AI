# Dockerfile for SkillMatch AI FastAPI ML Service
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies needed for PyMuPDF and scientific packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code, trained models, scripts, and taxonomy
COPY app/ ./app/
COPY scripts/ ./scripts/
COPY models/ ./models/
COPY reports/ ./reports/
COPY data/sample/ ./data/sample/

EXPOSE 8000

ENV PYTHONUNBUFFERED=1 \
    ML_HOST=0.0.0.0 \
    ML_PORT=8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
