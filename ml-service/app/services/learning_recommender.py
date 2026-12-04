"""
learning_recommender.py
Transparent, Rule-Based Learning Resource Recommender and Roadmap Generator for SkillMatch AI.
"""

from typing import Dict, List, Any, Optional

# Verified and stable learning resources (official documentation, reputable platforms)
LEARNING_CATALOG: Dict[str, List[Dict[str, Any]]] = {
    "Docker": [
        {
            "title": "Docker Official Getting Started Guide",
            "provider": "Docker Docs",
            "url": "https://docs.docker.com/get-started/",
            "type": "Documentation",
            "difficulty": "Beginner",
            "verified": True
        },
        {
            "title": "Docker for Developers",
            "provider": "freeCodeCamp",
            "url": "https://www.freecodecamp.org/news/docker-for-developers/",
            "type": "Article / Tutorial",
            "difficulty": "Intermediate",
            "verified": True
        }
    ],
    "Kubernetes": [
        {
            "title": "Kubernetes Official Tutorials: Learn Kubernetes Basics",
            "provider": "Kubernetes.io",
            "url": "https://kubernetes.io/docs/tutorials/kubernetes-basics/",
            "type": "Interactive Tutorial",
            "difficulty": "Intermediate",
            "verified": True
        }
    ],
    "TypeScript": [
        {
            "title": "TypeScript for JavaScript Programmers",
            "provider": "TypeScript Official Handbook",
            "url": "https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html",
            "type": "Documentation",
            "difficulty": "Beginner-Intermediate",
            "verified": True
        }
    ],
    "React": [
        {
            "title": "Quick Start — The Official React Documentation",
            "provider": "React.dev",
            "url": "https://react.dev/learn",
            "type": "Interactive Documentation",
            "difficulty": "Beginner",
            "verified": True
        }
    ],
    "Node.js": [
        {
            "title": "Introduction to Node.js",
            "provider": "Nodejs.org",
            "url": "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs",
            "type": "Documentation",
            "difficulty": "Beginner",
            "verified": True
        }
    ],
    "Python": [
        {
            "title": "The Python Tutorial",
            "provider": "Python.org Official Documentation",
            "url": "https://docs.python.org/3/tutorial/",
            "type": "Documentation",
            "difficulty": "Beginner",
            "verified": True
        }
    ],
    "PostgreSQL": [
        {
            "title": "PostgreSQL Official Tutorial",
            "provider": "PostgreSQL.org",
            "url": "https://www.postgresql.org/docs/current/tutorial.html",
            "type": "Documentation",
            "difficulty": "Beginner-Intermediate",
            "verified": True
        }
    ],
    "MongoDB": [
        {
            "title": "MongoDB Developer Center & Getting Started",
            "provider": "MongoDB University",
            "url": "https://www.mongodb.com/developer/products/mongodb/cheat-sheet/",
            "type": "Tutorial / Reference",
            "difficulty": "Beginner",
            "verified": True
        }
    ],
    "AWS": [
        {
            "title": "AWS Cloud Essentials Learning Path",
            "provider": "AWS Skill Builder",
            "url": "https://explore.skillbuilder.aws/learn",
            "type": "Course",
            "difficulty": "Beginner",
            "verified": True
        }
    ],
    "FastAPI": [
        {
            "title": "FastAPI Tutorial — User Guide",
            "provider": "FastAPI Tiangolo",
            "url": "https://fastapi.tiangolo.com/tutorial/",
            "type": "Documentation",
            "difficulty": "Beginner-Intermediate",
            "verified": True
        }
    ],
    "scikit-learn": [
        {
            "title": "Getting Started with scikit-learn",
            "provider": "scikit-learn.org",
            "url": "https://scikit-learn.org/stable/getting_started.html",
            "type": "Documentation",
            "difficulty": "Intermediate",
            "verified": True
        }
    ],
    "Machine Learning": [
        {
            "title": "Google Machine Learning Crash Course",
            "provider": "Google Developers",
            "url": "https://developers.google.com/machine-learning/crash-course",
            "type": "Course",
            "difficulty": "Intermediate",
            "verified": True
        }
    ],
    "CI/CD": [
        {
            "title": "Understanding GitHub Actions",
            "provider": "GitHub Docs",
            "url": "https://docs.github.com/en/actions/learn-github-actions/understanding-github-actions",
            "type": "Documentation",
            "difficulty": "Beginner-Intermediate",
            "verified": True
        }
    ],
    "REST APIs": [
        {
            "title": "Architectural Styles and the Design of Network-based Software Architectures (REST)",
            "provider": "Roy Fielding / MDN Web Docs",
            "url": "https://developer.mozilla.org/en-US/docs/Glossary/REST",
            "type": "Reference",
            "difficulty": "Beginner",
            "verified": True
        }
    ]
}

PROJECT_EXERCISES: Dict[str, str] = {
    "Docker": "Containerize a full-stack web application with a multi-stage Dockerfile and docker-compose.",
    "Kubernetes": "Deploy a multi-replica service with ConfigMaps, Secrets, and an Ingress controller on Minikube.",
    "TypeScript": "Refactor a vanilla JavaScript Express API to strict TypeScript with Zod schema validation.",
    "React": "Build an accessible, responsive dashboard with custom hooks and state management.",
    "Node.js": "Implement a RESTful API with JWT authentication, rate limiting, and structured logging.",
    "PostgreSQL": "Design a relational schema with foreign key constraints, indexes, and write complex JOIN queries.",
    "MongoDB": "Implement document modeling for an e-commerce platform with aggregation pipelines.",
    "AWS": "Deploy a static frontend on S3/CloudFront and a containerized backend on ECS or App Runner.",
    "FastAPI": "Develop an asynchronous ML inference API with Pydantic schemas and automated OpenAPI docs.",
    "Machine Learning": "Build an end-to-end classification pipeline with cross-validation and confusion matrix evaluation.",
    "CI/CD": "Create a GitHub Actions workflow that executes linter checks, automated unit tests, and builds a Docker image on push."
}


class LearningRecommender:
    def __init__(self, catalog: Optional[Dict[str, List[Dict[str, Any]]]] = None):
        self.catalog = catalog or LEARNING_CATALOG

    def recommend_for_skills(self, missing_skills: List[str]) -> List[Dict[str, Any]]:
        """Return learning resources for a list of detected skill gaps."""
        recommendations = []
        for skill in missing_skills:
            resources = self.catalog.get(skill, [])
            if not resources:
                # Fallback to search-verified reputable portal
                resources = [{
                    "title": f"Learn {skill} — Guides & Best Practices",
                    "provider": "Developer Roadmaps / MDN",
                    "url": f"https://roadmap.sh/",
                    "type": "Roadmap / Guide",
                    "difficulty": "All Levels",
                    "verified": False,
                    "review_notice": "Generic reference portal link (requires candidate verification)"
                }]

            recommendations.append({
                "skill": skill,
                "suggested_exercise": PROJECT_EXERCISES.get(skill, f"Build a practical mini-project integrating {skill} into your existing tech stack."),
                "resources": resources
            })
        return recommendations

    def generate_roadmap(self, missing_skills: List[str], target_role: str = "Software Engineer") -> List[Dict[str, Any]]:
        """
        Generates a structured, prioritized step-by-step roadmap for skill gaps.
        """
        if not missing_skills:
            return []

        roadmap = []
        for index, skill in enumerate(missing_skills, 1):
            recs = self.recommend_for_skills([skill])[0]
            priority = "High" if index <= 2 else "Medium" if index <= 4 else "Low"

            roadmap.append({
                "step": index,
                "priority_level": priority,
                "skill": skill,
                "rationale": f"Identified as required for target {target_role} roles, but not detected in current resume text.",
                "suggested_project": recs["suggested_exercise"],
                "resources": recs["resources"]
            })
        return roadmap
