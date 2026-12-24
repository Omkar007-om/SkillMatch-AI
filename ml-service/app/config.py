"""
config.py
Configuration settings for SkillMatch AI FastAPI Service.
"""

import os

class Settings:
    PROJECT_NAME: str = "SkillMatch AI ML Service"
    VERSION: str = "1.0.0"
    HOST: str = os.getenv("ML_HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", os.getenv("ML_PORT", "8000")))
    MODELS_DIR: str = os.getenv("ML_MODEL_DIR", "models")
    REPORTS_DIR: str = os.getenv("ML_REPORTS_DIR", "reports")
    EMBEDDING_MODEL_NAME: str = os.getenv("EMBEDDING_MODEL_NAME", "sentence-transformers/all-MiniLM-L6-v2")
    DEFAULT_SEMANTIC_WEIGHT: float = float(os.getenv("SEMANTIC_WEIGHT", "0.6"))
    DEFAULT_SKILL_WEIGHT: float = float(os.getenv("SKILL_WEIGHT", "0.4"))
    ALLOWED_ORIGINS: list = [
        origin.strip()
        for origin in os.getenv(
            "ML_CORS_ORIGINS",
            "http://localhost:5000,http://localhost:5173,http://127.0.0.1:5000,http://127.0.0.1:5173"
        ).split(",")
    ]


settings = Settings()
