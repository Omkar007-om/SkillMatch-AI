"""
skill_extractor.py
Skill Extraction, Boundary-Aware Matching, Evidence Snippet Extraction, and Gap Analysis.
"""

import re
from typing import Dict, List, Set, Any, Optional

# Default comprehensive and extensible skill taxonomy
DEFAULT_SKILL_TAXONOMY: Dict[str, Dict[str, Any]] = {
    # Programming Languages
    "python": {
        "canonical": "Python",
        "category": "Programming Languages",
        "aliases": ["python", "python3", "py"]
    },
    "javascript": {
        "canonical": "JavaScript",
        "category": "Programming Languages",
        "aliases": ["javascript", "js", "ecmascript"]
    },
    "typescript": {
        "canonical": "TypeScript",
        "category": "Programming Languages",
        "aliases": ["typescript", "ts"]
    },
    "java": {
        "canonical": "Java",
        "category": "Programming Languages",
        "aliases": ["java", "core java", "j2ee"],
        "case_sensitive_aliases": []
    },
    "c++": {
        "canonical": "C++",
        "category": "Programming Languages",
        "aliases": ["c++", "cpp"]
    },
    "c#": {
        "canonical": "C#",
        "category": "Programming Languages",
        "aliases": ["c#", "c-sharp", "csharp", ".net c#"]
    },
    "go": {
        "canonical": "Go",
        "category": "Programming Languages",
        "aliases": ["golang", "go language"],
        "case_sensitive_aliases": ["Go"]
    },
    "rust": {
        "canonical": "Rust",
        "category": "Programming Languages",
        "aliases": ["rust", "rustlang"]
    },
    "ruby": {
        "canonical": "Ruby",
        "category": "Programming Languages",
        "aliases": ["ruby", "ruby on rails"]
    },
    "php": {
        "canonical": "PHP",
        "category": "Programming Languages",
        "aliases": ["php", "php8"]
    },
    "r": {
        "canonical": "R",
        "category": "Programming Languages",
        "aliases": ["r programming", "r language", "r-lang"],
        "case_sensitive_aliases": ["R"]
    },
    "sql": {
        "canonical": "SQL",
        "category": "Programming Languages",
        "aliases": ["sql", "t-sql", "pl/sql", "ansi sql"]
    },

    # Frontend Development
    "react": {
        "canonical": "React",
        "category": "Frontend Development",
        "aliases": ["react", "react.js", "reactjs"]
    },
    "vue": {
        "canonical": "Vue.js",
        "category": "Frontend Development",
        "aliases": ["vue", "vue.js", "vuejs"]
    },
    "angular": {
        "canonical": "Angular",
        "category": "Frontend Development",
        "aliases": ["angular", "angularjs", "angular 2+"]
    },
    "nextjs": {
        "canonical": "Next.js",
        "category": "Frontend Development",
        "aliases": ["next.js", "nextjs", "next js"]
    },
    "tailwind css": {
        "canonical": "Tailwind CSS",
        "category": "Frontend Development",
        "aliases": ["tailwind", "tailwindcss", "tailwind css"]
    },
    "html5": {
        "canonical": "HTML5",
        "category": "Frontend Development",
        "aliases": ["html", "html5"]
    },
    "css3": {
        "canonical": "CSS3",
        "category": "Frontend Development",
        "aliases": ["css", "css3", "sass", "scss"]
    },
    "redux": {
        "canonical": "Redux",
        "category": "Frontend Development",
        "aliases": ["redux", "redux toolkit", "rtk"]
    },

    # Backend Development
    "nodejs": {
        "canonical": "Node.js",
        "category": "Backend Development",
        "aliases": ["node", "node.js", "nodejs"]
    },
    "express": {
        "canonical": "Express.js",
        "category": "Backend Development",
        "aliases": ["express", "express.js", "expressjs"]
    },
    "fastapi": {
        "canonical": "FastAPI",
        "category": "Backend Development",
        "aliases": ["fastapi", "fast-api", "fast api"]
    },
    "django": {
        "canonical": "Django",
        "category": "Backend Development",
        "aliases": ["django", "django rest framework", "drf"]
    },
    "flask": {
        "canonical": "Flask",
        "category": "Backend Development",
        "aliases": ["flask", "flask-restful"]
    },
    "spring boot": {
        "canonical": "Spring Boot",
        "category": "Backend Development",
        "aliases": ["spring boot", "springboot", "spring framework"]
    },
    "graphql": {
        "canonical": "GraphQL",
        "category": "Backend Development",
        "aliases": ["graphql", "apollo graphql"]
    },
    "rest api": {
        "canonical": "REST APIs",
        "category": "Backend Development",
        "aliases": ["rest api", "restful api", "rest apis", "restful web services"]
    },

    # Databases
    "postgresql": {
        "canonical": "PostgreSQL",
        "category": "Databases",
        "aliases": ["postgresql", "postgres", "psql"]
    },
    "mysql": {
        "canonical": "MySQL",
        "category": "Databases",
        "aliases": ["mysql"]
    },
    "mongodb": {
        "canonical": "MongoDB",
        "category": "Databases",
        "aliases": ["mongodb", "mongo", "nosql mongodb"]
    },
    "redis": {
        "canonical": "Redis",
        "category": "Databases",
        "aliases": ["redis", "redis cache"]
    },
    "elasticsearch": {
        "canonical": "Elasticsearch",
        "category": "Databases",
        "aliases": ["elasticsearch", "elastic search", "elk"]
    },

    # Machine Learning & Data Science
    "machine learning": {
        "canonical": "Machine Learning",
        "category": "Machine Learning",
        "aliases": ["machine learning", "ml", "supervised learning"]
    },
    "deep learning": {
        "canonical": "Deep Learning",
        "category": "Machine Learning",
        "aliases": ["deep learning", "neural networks", "dl"]
    },
    "pytorch": {
        "canonical": "PyTorch",
        "category": "Machine Learning",
        "aliases": ["pytorch", "torch"]
    },
    "tensorflow": {
        "canonical": "TensorFlow",
        "category": "Machine Learning",
        "aliases": ["tensorflow", "tf", "keras"]
    },
    "scikit-learn": {
        "canonical": "scikit-learn",
        "category": "Data Science",
        "aliases": ["scikit-learn", "sklearn", "scikit learn"]
    },
    "pandas": {
        "canonical": "pandas",
        "category": "Data Science",
        "aliases": ["pandas"]
    },
    "numpy": {
        "canonical": "NumPy",
        "category": "Data Science",
        "aliases": ["numpy"]
    },
    "nlp": {
        "canonical": "Natural Language Processing (NLP)",
        "category": "Machine Learning",
        "aliases": ["nlp", "natural language processing", "text mining"]
    },
    "computer vision": {
        "canonical": "Computer Vision",
        "category": "Machine Learning",
        "aliases": ["computer vision", "opencv", "cv"]
    },
    "transformers": {
        "canonical": "Transformers",
        "category": "Machine Learning",
        "aliases": ["hugging face", "huggingface", "transformers", "bert", "llm", "large language models"]
    },

    # Cloud Computing & DevOps
    "docker": {
        "canonical": "Docker",
        "category": "DevOps",
        "aliases": ["docker", "containerization", "containers"]
    },
    "kubernetes": {
        "canonical": "Kubernetes",
        "category": "DevOps",
        "aliases": ["kubernetes", "k8s"]
    },
    "aws": {
        "canonical": "AWS",
        "category": "Cloud Computing",
        "aliases": ["aws", "amazon web services", "ec2", "s3", "lambda"]
    },
    "gcp": {
        "canonical": "Google Cloud (GCP)",
        "category": "Cloud Computing",
        "aliases": ["gcp", "google cloud", "google cloud platform"]
    },
    "azure": {
        "canonical": "Azure",
        "category": "Cloud Computing",
        "aliases": ["azure", "microsoft azure"]
    },
    "ci/cd": {
        "canonical": "CI/CD",
        "category": "DevOps",
        "aliases": ["ci/cd", "cicd", "github actions", "gitlab ci", "jenkins"]
    },
    "terraform": {
        "canonical": "Terraform",
        "category": "Cloud Computing",
        "aliases": ["terraform", "infrastructure as code", "iac"]
    },
    "linux": {
        "canonical": "Linux",
        "category": "Software Engineering Tools",
        "aliases": ["linux", "unix", "bash", "shell scripting"]
    },
    "git": {
        "canonical": "Git",
        "category": "Software Engineering Tools",
        "aliases": ["git", "github", "gitlab", "version control"]
    },

    # Testing & Software Engineering
    "jest": {
        "canonical": "Jest",
        "category": "Software Engineering Tools",
        "aliases": ["jest", "vitest", "mocha"]
    },
    "pytest": {
        "canonical": "pytest",
        "category": "Software Engineering Tools",
        "aliases": ["pytest", "unittest"]
    },
    "agile": {
        "canonical": "Agile / Scrum",
        "category": "Software Engineering Tools",
        "aliases": ["agile", "scrum", "kanban", "jira"]
    }
}


class SkillExtractor:
    def __init__(self, taxonomy: Optional[Dict[str, Dict[str, Any]]] = None):
        self.taxonomy = taxonomy or DEFAULT_SKILL_TAXONOMY
        self._compiled_patterns = self._build_patterns()

    def _build_patterns(self) -> List[Dict[str, Any]]:
        """Precompile regex patterns with robust word boundaries to prevent false substrings."""
        patterns = []
        for skill_id, info in self.taxonomy.items():
            canonical = info["canonical"]
            category = info.get("category", "General")
            aliases = info.get("aliases", [skill_id])
            cs_aliases = info.get("case_sensitive_aliases", [])

            for alias in aliases:
                escaped = re.escape(alias.strip())
                pattern_str = rf"(?<![a-zA-Z0-9_#+]){escaped}(?![a-zA-Z0-9_#+])"
                pattern = re.compile(pattern_str, re.IGNORECASE)
                patterns.append({
                    "skill_id": skill_id,
                    "canonical": canonical,
                    "category": category,
                    "alias": alias,
                    "regex": pattern
                })

            for cs_alias in cs_aliases:
                escaped = re.escape(cs_alias.strip())
                pattern_str = rf"(?<![a-zA-Z0-9_#+]){escaped}(?![a-zA-Z0-9_#+])"
                pattern = re.compile(pattern_str)  # Case sensitive
                patterns.append({
                    "skill_id": skill_id,
                    "canonical": canonical,
                    "category": category,
                    "alias": cs_alias,
                    "regex": pattern
                })
        return patterns

    def extract_skills_with_evidence(self, text: str) -> List[Dict[str, Any]]:
        """
        Extracts skills and preserves contextual evidence snippets where the skill was found.
        """
        if not text or not isinstance(text, str):
            return []

        detected_map: Dict[str, Dict[str, Any]] = {}

        for item in self._compiled_patterns:
            skill_id = item["skill_id"]
            canonical = item["canonical"]
            category = item["category"]
            regex = item["regex"]

            for match in regex.finditer(text):
                start, end = match.span()
                # Extract evidence window (~40 chars before and after)
                snippet_start = max(0, start - 40)
                snippet_end = min(len(text), end + 40)
                raw_snippet = text[snippet_start:snippet_end].replace("\n", " ").strip()
                evidence = f"...{raw_snippet}..." if snippet_start > 0 or snippet_end < len(text) else raw_snippet

                if skill_id not in detected_map:
                    detected_map[skill_id] = {
                        "skill_id": skill_id,
                        "canonical": canonical,
                        "category": category,
                        "matched_term": match.group(0),
                        "evidence": evidence,
                        "count": 1
                    }
                else:
                    detected_map[skill_id]["count"] += 1

        return list(detected_map.values())

    def extract_skill_names(self, text: str) -> List[str]:
        """Convenience method returning list of canonical skill names."""
        results = self.extract_skills_with_evidence(text)
        return [r["canonical"] for r in results]

    def analyze_skill_gap(
        self,
        resume_skills: List[str],
        job_required_skills: List[str],
        job_preferred_skills: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Computes matched skills and missing skill gaps between a resume and a job posting.
        """
        job_preferred = job_preferred_skills or []
        resume_set: Set[str] = {s.lower().strip() for s in resume_skills}
        required_set: Set[str] = {s.lower().strip() for s in job_required_skills}
        preferred_set: Set[str] = {s.lower().strip() for s in job_preferred}

        # Normalize to canonical if possible
        def get_canonical(s_lower: str) -> str:
            for info in self.taxonomy.values():
                if info["canonical"].lower() == s_lower or s_lower in [a.lower() for a in info.get("aliases", [])]:
                    return info["canonical"]
            return s_lower.title()

        matched_skills: List[str] = []
        missing_required: List[str] = []
        missing_preferred: List[str] = []

        for req in required_set:
            if req in resume_set:
                matched_skills.append(get_canonical(req))
            else:
                missing_required.append(get_canonical(req))

        for pref in preferred_set:
            if pref in resume_set:
                canon = get_canonical(pref)
                if canon not in matched_skills:
                    matched_skills.append(canon)
            else:
                canon = get_canonical(pref)
                if canon not in missing_required:
                    missing_preferred.append(canon)

        # Overlap percentage based primarily on required skills
        total_eval_skills = len(required_set)
        if total_eval_skills == 0:
            overlap_pct = 100.0 if len(resume_set) > 0 else 0.0
        else:
            matched_required_count = len(required_set - set(s.lower() for s in missing_required))
            overlap_pct = round((matched_required_count / total_eval_skills) * 100, 1)

        return {
            "matched_skills": sorted(matched_skills),
            "missing_required_skills": sorted(missing_required),
            "missing_preferred_skills": sorted(missing_preferred),
            "skills_overlap_percentage": overlap_pct,
            "disclaimer": "Note: 'Missing skills' indicates items not explicitly detected in the resume text, not a definitive absence of candidate capability."
        }
