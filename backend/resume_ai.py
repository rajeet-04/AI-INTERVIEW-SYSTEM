import json
from typing import List, Dict, Optional
from ai_client import get_client, get_model

# Role-specific keyword banks for common tech roles
ROLE_KEYWORDS = {
    "python": {
        "technical": [
            "Python",
            "FastAPI",
            "Django",
            "Flask",
            "REST API",
            "GraphQL",
            "SQL",
            "PostgreSQL",
            "MongoDB",
            "Redis",
            "Docker",
            "Kubernetes",
            "AWS",
            "GCP",
            "Azure",
            "CI/CD",
            "Git",
            "Agile",
            "TDD",
            "Machine Learning",
            "Data Analysis",
            "Pandas",
            "NumPy",
        ],
        "soft_skills": [
            "Problem Solving",
            "Communication",
            "Team Collaboration",
            "Documentation",
            "Code Review",
            "Mentoring",
        ],
    },
    "frontend": {
        "technical": [
            "React",
            "Vue",
            "Angular",
            "JavaScript",
            "TypeScript",
            "HTML",
            "CSS",
            "SASS",
            "Webpack",
            "Vite",
            "Next.js",
            "REST API",
            "GraphQL",
            "Testing",
            "Jest",
            "Cypress",
            "Responsive Design",
            "Accessibility",
            "Performance Optimization",
        ],
        "soft_skills": [
            "UI/UX Awareness",
            "Communication",
            "Problem Solving",
            "Attention to Detail",
            "Collaboration",
        ],
    },
    "fullstack": {
        "technical": [
            "Python",
            "JavaScript",
            "TypeScript",
            "React",
            "Node.js",
            "SQL",
            "PostgreSQL",
            "MongoDB",
            "REST API",
            "Docker",
            "AWS",
            "Git",
            "CI/CD",
            "Agile",
            "Testing",
        ],
        "soft_skills": [
            "Communication",
            "Problem Solving",
            "Adaptability",
            "Full-Stack Thinking",
            "Documentation",
        ],
    },
    "backend": {
        "technical": [
            "Java",
            "Python",
            "Go",
            "Node.js",
            "C#",
            "REST API",
            "GraphQL",
            "SQL",
            "PostgreSQL",
            "MySQL",
            "MongoDB",
            "Redis",
            "Microservices",
            "Docker",
            "Kubernetes",
            "AWS",
            "CI/CD",
            "Design Patterns",
            "Caching",
            "Message Queues",
        ],
        "soft_skills": [
            "Communication",
            "Problem Solving",
            "Code Review",
            "Documentation",
            "Mentoring",
        ],
    },
    "default": {
        "technical": [
            "Programming",
            "Development",
            "Testing",
            "Debugging",
            "Git",
            "SQL",
            "API",
            "Cloud",
            "Agile",
            "Problem Solving",
        ],
        "soft_skills": ["Communication", "Teamwork", "Problem Solving", "Adaptability"],
    },
}


def detect_role_category(role: str) -> str:
    """Detect role category for keyword matching."""
    role_lower = role.lower()

    if any(kw in role_lower for kw in ["python", "django", "flask"]):
        return "python"
    if any(kw in role_lower for kw in ["frontend", "front-end", "react", "vue", "ui"]):
        return "frontend"
    if any(kw in role_lower for kw in ["backend", "back-end", "server"]):
        return "backend"
    if any(kw in role_lower for kw in ["fullstack", "full-stack", "full stack"]):
        return "fullstack"
    return "default"


def analyze_resume(resume_text: str, target_role: str = None) -> Dict:
    """
    Enhanced resume analysis with keyword matching for target roles.

    Args:
        resume_text: The resume content to analyze
        target_role: Optional target job role for keyword comparison

    Returns:
        Structured analysis with scores, detected skills, missing keywords
    """
    role_category = detect_role_category(target_role) if target_role else "default"
    keywords = ROLE_KEYWORDS.get(role_category, ROLE_KEYWORDS["default"])

    # Build analysis prompt
    prompt = f"""You are an expert ATS (Applicant Tracking System) resume analyst.

    Analyze the following resume and provide a detailed structured analysis.

    TARGET ROLE: {target_role or "General"}
    ROLE CATEGORY: {role_category}

    IMPORTANT KEYWORDS TO CHECK FOR THIS ROLE:
    Technical Skills: {", ".join(keywords["technical"][:15])}
    Soft Skills: {", ".join(keywords["soft_skills"][:10])}

    RESUME TO ANALYZE:
    {resume_text}

    Provide your analysis as a JSON object with this exact structure (no markdown, no text outside JSON):

    {{
        "overall_score": <number 0-100>,
        "sections": {{
            "formatting": {{
                "score": <number 0-100>,
                "feedback": "<2-3 sentences on resume structure and formatting>"
            }},
            "experience": {{
                "score": <number 0-100>,
                "feedback": "<2-3 sentences on work experience descriptions>"
            }},
            "skills": {{
                "score": <number 0-100>,
                "feedback": "<2-3 sentences on skills section>"
            }}
        }},
        "detected_skills": [
            "<skill 1 that appears in the resume>",
            "<skill 2>",
            ...
        ],
        "missing_keywords": {{
            "technical": [
                "<important technical keyword missing from resume>",
                ...
            ],
            "soft_skills": [
                "<important soft skill missing>",
                ...
            ]
        }},
        "improvement_suggestions": [
            "<specific actionable suggestion 1>",
            "<specific actionable suggestion 2>",
            "<specific actionable suggestion 3>"
        ],
        "ats_optimization": {{
            "score": <number 0-100>,
            "issues": [
                "<ATS issue 1>",
                "<ATS issue 2>"
            ],
            "recommendations": [
                "<recommendation to fix issue 1>",
                "<recommendation to fix issue 2>"
            ]
        }}
    }}

    Guidelines:
    - Score based on relevance to target role
    - detected_skills should list ONLY skills explicitly mentioned in the resume
    - missing_keywords should be relevant, commonly requested skills for this role type
    - improvement_suggestions should be specific and actionable
    - ATS issues include: missing contact info, poor formatting, keyword stuffing detection
    """

    try:
        client = get_client()
        model = get_model("general")
        print(f"\n[OLLAMA DEBUG] Calling model: {model}")
        print(f"[OLLAMA DEBUG] Prompt length: {len(prompt)} chars")
        print(f"[OLLAMA DEBUG] Prompt preview: {prompt[:500]}...\n")

        response = client.chat(
            model=model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a professional resume analyst specializing in ATS optimization.",
                },
                {"role": "user", "content": prompt},
            ],
        )

        raw_content = response.message.content.strip()
        print(f"[OLLAMA DEBUG] Response length: {len(raw_content)} chars")
        print(f"[OLLAMA DEBUG] Response preview: {raw_content[:500]}...\n")
        print(f"[OLLAMA DEBUG] SUCCESS - AI analysis completed!")

        # Parse JSON response - clean control characters first
        if raw_content.startswith("```"):
            raw_content = raw_content.split("```")[1]
            if raw_content.startswith("json"):
                raw_content = raw_content[4:]
            raw_content = raw_content.strip()

        # Remove invalid control characters
        import re

        raw_content = re.sub(r"[\x00-\x1F\x7F-\x9F]", "", raw_content)

        result = json.loads(raw_content)

        # Validate structure
        required_keys = [
            "overall_score",
            "sections",
            "detected_skills",
            "missing_keywords",
            "improvement_suggestions",
            "ats_optimization",
        ]
        for key in required_keys:
            if key not in result:
                result[key] = _get_default_value(key)

        return result

    except Exception as e:
        print(f"AI analysis failed: {e}")
        # Fallback to basic analysis
        return _generate_fallback_analysis(resume_text, target_role, keywords)


def _get_default_value(key: str) -> any:
    """Return default value for missing keys."""
    defaults = {
        "overall_score": 50,
        "sections": {
            "formatting": {"score": 50, "feedback": "Unable to analyze"},
            "experience": {"score": 50, "feedback": "Unable to analyze"},
            "skills": {"score": 50, "feedback": "Unable to analyze"},
        },
        "detected_skills": [],
        "missing_keywords": {"technical": [], "soft_skills": []},
        "improvement_suggestions": [
            "Review resume formatting",
            "Add more specific skills",
        ],
        "ats_optimization": {"score": 50, "issues": [], "recommendations": []},
    }
    return defaults.get(key, None)


def _generate_fallback_analysis(
    resume_text: str, target_role: str, keywords: Dict
) -> Dict:
    """Generate basic analysis when JSON parsing fails."""
    # Count keyword matches as a simple heuristic
    resume_lower = resume_text.lower()
    detected = []
    missing_technical = []

    for skill in keywords["technical"]:
        if skill.lower() in resume_lower:
            detected.append(skill)
        else:
            missing_technical.append(skill)

    score = min(100, int(len(detected) / max(1, len(keywords["technical"])) * 100))

    return {
        "overall_score": score,
        "sections": {
            "formatting": {"score": 70, "feedback": "Basic formatting detected"},
            "experience": {"score": score, "feedback": "Experience description varies"},
            "skills": {"score": score, "feedback": "Skills section analysis complete"},
        },
        "detected_skills": detected[:10],
        "missing_keywords": {
            "technical": missing_technical[:5],
            "soft_skills": keywords["soft_skills"][:3],
        },
        "improvement_suggestions": [
            f"Add more {target_role or 'relevant'} skills",
            "Quantify achievements with numbers",
            "Use action verbs",
        ],
        "ats_optimization": {
            "score": 60,
            "issues": ["Basic ATS compatibility"],
            "recommendations": [
                "Use standard section headers",
                "Avoid tables in main content",
            ],
        },
    }


def get_role_suggestions(partial_role: str) -> List[str]:
    """Get role suggestions as user types."""
    all_roles = [
        "Python Backend Developer",
        "Frontend Developer",
        "Full Stack Developer",
        "React Developer",
        "Java Developer",
        "Go Developer",
        "DevOps Engineer",
        "Data Scientist",
        "Machine Learning Engineer",
        "Software Engineer",
    ]

    if not partial_role:
        return all_roles

    partial = partial_role.lower()
    return [r for r in all_roles if partial in r.lower()][:5]
