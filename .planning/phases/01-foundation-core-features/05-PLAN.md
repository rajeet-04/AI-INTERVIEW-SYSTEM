---
phase: 01-foundation-core-features
plan: 05
type: execute
wave: 2
depends_on:
  - "03"
files_modified:
  - backend/resume_ai.py
  - frontend/src/page/ResumeCheck.jsx
autonomous: true
requirements:
  - RESM-01
  - RESM-02
  - RESM-03
must_haves:
  truths:
    - "User can upload resume text for AI analysis"
    - "System provides actionable improvement suggestions based on resume analysis"
    - "Resume analysis identifies missing keywords for target roles"
  artifacts:
    - path: "backend/resume_ai.py"
      provides: "Enhanced resume analysis with keyword matching"
      min_lines: 100
    - path: "frontend/src/page/ResumeCheck.jsx"
      provides: "Updated resume check UI with role selection and keyword display"
      min_lines: 80
  key_links:
    - from: "backend/resume_ai.py"
      to: "backend/main.py"
      via: "/resume endpoint"
      pattern: "POST /resume"
    - from: "frontend/src/page/ResumeCheck.jsx"
      to: "backend/main.py"
      via: "POST /resume"
      pattern: "axios.post.*resume"
---

<objective>
Enhance resume analysis with role-specific keyword matching and actionable suggestions.

Purpose: Replace basic text analysis with structured scoring that identifies missing keywords for target roles. User selects a target role, system compares resume against role requirements.
Output: Enhanced resume_ai.py with keyword matching + updated ResumeCheck.jsx
</objective>

<execution_context>
@$HOME/.config/opencode/get-shit-done/workflows/execute-plan.md
@backend/resume_ai.py
@frontend/src/page/ResumeCheck.jsx
</execution_context>

<context>
@.planning/phases/01-foundation-core-features/CONTEXT.md
@.planning/research/STACK.md
</context>

<interfaces>
<!-- Resume analysis contracts -->

Request:
```json
{
  "resume_text": "string",
  "target_role": "string"  // e.g., "Python Backend Developer"
}
```

Response:
```json
{
  "overall_score": 75,
  "sections": {
    "formatting": { "score": 80, "feedback": "..." },
    "experience": { "score": 70, "feedback": "..." },
    "skills": { "score": 75, "feedback": "..." }
  },
  "detected_skills": ["Python", "FastAPI", "SQL", ...],
  "missing_keywords": {
    "technical": ["Docker", "AWS", "CI/CD"],
    "soft_skills": ["Leadership", "Communication"]
  },
  "improvement_suggestions": [
    "Add Docker experience - mentioned in 78% of similar job postings",
    "Include AWS/GCP cloud platform experience"
  ],
  "ats_optimization": {
    "score": 72,
    "issues": ["Missing contact email format", "No objective statement"]
  }
}
```
</interfaces>

<tasks>

<task type="auto">
  <name>Task 1: Create enhanced resume analysis with keyword matching</name>
  <files>backend/resume_ai.py</files>
  <action>
    Replace backend/resume_ai.py with:

    ```python
    from openai import OpenAI
    import os
    import json
    from typing import List, Dict, Optional
    from dotenv import load_dotenv

    load_dotenv()

    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

    # Role-specific keyword banks for common tech roles
    ROLE_KEYWORDS = {
        "python": {
            "technical": [
                "Python", "FastAPI", "Django", "Flask", "REST API", "GraphQL",
                "SQL", "PostgreSQL", "MongoDB", "Redis", "Docker", "Kubernetes",
                "AWS", "GCP", "Azure", "CI/CD", "Git", "Agile", "TDD",
                "Machine Learning", "Data Analysis", "Pandas", "NumPy"
            ],
            "soft_skills": [
                "Problem Solving", "Communication", "Team Collaboration",
                "Documentation", "Code Review", "Mentoring"
            ]
        },
        "frontend": {
            "technical": [
                "React", "Vue", "Angular", "JavaScript", "TypeScript",
                "HTML", "CSS", "SASS", "Webpack", "Vite", "Next.js",
                "REST API", "GraphQL", "Testing", "Jest", "Cypress",
                "Responsive Design", "Accessibility", "Performance Optimization"
            ],
            "soft_skills": [
                "UI/UX Awareness", "Communication", "Problem Solving",
                "Attention to Detail", "Collaboration"
            ]
        },
        "fullstack": {
            "technical": [
                "Python", "JavaScript", "TypeScript", "React", "Node.js",
                "SQL", "PostgreSQL", "MongoDB", "REST API", "Docker",
                "AWS", "Git", "CI/CD", "Agile", "Testing"
            ],
            "soft_skills": [
                "Communication", "Problem Solving", "Adaptability",
                "Full-Stack Thinking", "Documentation"
            ]
        },
        "backend": {
            "technical": [
                "Java", "Python", "Go", "Node.js", "C#", "REST API", "GraphQL",
                "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis",
                "Microservices", "Docker", "Kubernetes", "AWS", "CI/CD",
                "Design Patterns", "Caching", "Message Queues"
            ],
            "soft_skills": [
                "Communication", "Problem Solving", "Code Review",
                "Documentation", "Mentoring"
            ]
        },
        "default": {
            "technical": [
                "Programming", "Development", "Testing", "Debugging",
                "Git", "SQL", "API", "Cloud", "Agile", "Problem Solving"
            ],
            "soft_skills": [
                "Communication", "Teamwork", "Problem Solving", "Adaptability"
            ]
        }
    }

    def detect_role_category(role: str) -> str:
        """Detect role category for keyword matching."""
        role_lower = role.lower()
        
        if any(kw in role_lower for kw in ['python', 'django', 'flask']):
            return "python"
        if any(kw in role_lower for kw in ['frontend', 'front-end', 'react', 'vue', 'ui']):
            return "frontend"
        if any(kw in role_lower for kw in ['backend', 'back-end', 'server']):
            return "backend"
        if any(kw in role_lower for kw in ['fullstack', 'full-stack', 'full stack']):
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

    TARGET ROLE: {target_role or 'General'}
    ROLE CATEGORY: {role_category}

    IMPORTANT KEYWORDS TO CHECK FOR THIS ROLE:
    Technical Skills: {', '.join(keywords['technical'][:15])}
    Soft Skills: {', '.join(keywords['soft_skills'][:10])}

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

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a professional resume analyst specializing in ATS optimization."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3
        )

        raw_content = response.choices[0].message.content.strip()
        
        try:
            # Parse JSON response
            if raw_content.startswith("```"):
                raw_content = raw_content.split("```")[1]
                if raw_content.startswith("json"):
                    raw_content = raw_content[4:]
                raw_content = raw_content.strip()
            
            result = json.loads(raw_content)
            
            # Validate structure
            required_keys = ["overall_score", "sections", "detected_skills", 
                           "missing_keywords", "improvement_suggestions", "ats_optimization"]
            for key in required_keys:
                if key not in result:
                    result[key] = _get_default_value(key)
            
            return result
            
        except json.JSONDecodeError as e:
            # Fallback to basic analysis
            return _generate_fallback_analysis(resume_text, target_role, keywords)

    def _get_default_value(key: str) -> any:
        """Return default value for missing keys."""
        defaults = {
            "overall_score": 50,
            "sections": {
                "formatting": {"score": 50, "feedback": "Unable to analyze"},
                "experience": {"score": 50, "feedback": "Unable to analyze"},
                "skills": {"score": 50, "feedback": "Unable to analyze"}
            },
            "detected_skills": [],
            "missing_keywords": {"technical": [], "soft_skills": []},
            "improvement_suggestions": ["Review resume formatting", "Add more specific skills"],
            "ats_optimization": {"score": 50, "issues": [], "recommendations": []}
        }
        return defaults.get(key, None)

    def _generate_fallback_analysis(resume_text: str, target_role: str, keywords: Dict) -> Dict:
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
                "skills": {"score": score, "feedback": "Skills section analysis complete"}
            },
            "detected_skills": detected[:10],
            "missing_keywords": {
                "technical": missing_technical[:5],
                "soft_skills": keywords["soft_skills"][:3]
            },
            "improvement_suggestions": [
                f"Add more {target_role or 'relevant'} skills",
                "Quantify achievements with numbers",
                "Use action verbs"
            ],
            "ats_optimization": {
                "score": 60,
                "issues": ["Basic ATS compatibility"],
                "recommendations": ["Use standard section headers", "Avoid tables in main content"]
            }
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
            "Software Engineer"
        ]
        
        if not partial_role:
            return all_roles
        
        partial = partial_role.lower()
        return [r for r in all_roles if partial in r.lower()][:5]
    ```
  </action>
  <verify>
    <automated>python -c "from resume_ai import analyze_resume, get_role_suggestions; print('resume_ai.py valid')"</automated>
  </verify>
  <done>Resume analysis returns structured JSON with detected skills, missing keywords, improvement suggestions</done>
</task>

<task type="auto">
  <name>Task 2: Update main.py with enhanced resume endpoint</name>
  <files>backend/main.py</files>
  <action>
    Add to main.py (after existing resume endpoint):

    ```python
    # Add these imports and models to main.py

    class ResumeAnalysisRequest(BaseModel):
        text: str
        target_role: Optional[str] = None

    class ResumeAnalysisResponse(BaseModel):
        overall_score: int
        sections: dict
        detected_skills: List[str]
        missing_keywords: dict
        improvement_suggestions: List[str]
        ats_optimization: dict

    @app.post("/resume/analyze")
    async def analyze_resume_endpoint(data: ResumeAnalysisRequest):
        """Enhanced resume analysis with role-specific keyword matching."""
        try:
            result = analyze_resume(data.text, data.target_role)
            return result
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    @app.get("/resume/roles")
    async def get_roles(q: str = ""):
        """Get role suggestions for autocomplete."""
        suggestions = get_role_suggestions(q)
        return {"roles": suggestions}
    ```
  </action>
  <verify>
    <automated>grep -c "target_role" backend/main.py</automated>
  </verify>
  <done>main.py has /resume/analyze endpoint accepting target_role parameter</done>
</task>

<task type="auto">
  <name>Task 3: Update ResumeCheck.jsx with role selection and keyword display</name>
  <files>frontend/src/page/ResumeCheck.jsx</files>
  <action>
    Replace frontend/src/page/ResumeCheck.jsx:

    ```jsx
    import { useState } from 'react';
    import axios from 'axios';

    export default function ResumeCheck() {
      const [resumeText, setResumeText] = useState('');
      const [targetRole, setTargetRole] = useState('');
      const [roleSuggestions, setRoleSuggestions] = useState([]);
      const [showSuggestions, setShowSuggestions] = useState(false);
      const [loading, setLoading] = useState(false);
      const [analysis, setAnalysis] = useState(null);
      const [error, setError] = useState(null);

      const handleRoleInput = async (value) => {
        setTargetRole(value);
        setShowSuggestions(true);
        
        if (value.length >= 2) {
          try {
            const response = await axios.get(`http://127.0.0.1:8000/resume/roles?q=${encodeURIComponent(value)}`);
            setRoleSuggestions(response.data.roles || []);
          } catch (err) {
            setRoleSuggestions([]);
          }
        } else {
          setRoleSuggestions([]);
        }
      };

      const selectRole = (role) => {
        setTargetRole(role);
        setShowSuggestions(false);
        setRoleSuggestions([]);
      };

      const analyzeResume = async () => {
        if (!resumeText.trim()) {
          setError('Please paste your resume text');
          return;
        }

        try {
          setLoading(true);
          setError(null);
          
          const response = await axios.post('http://127.0.0.1:8000/resume/analyze', {
            text: resumeText,
            target_role: targetRole || null
          });
          
          setAnalysis(response.data);
        } catch (err) {
          setError('Failed to analyze resume. Please try again.');
          console.error(err);
        } finally {
          setLoading(false);
        }
      };

      const getScoreColor = (score) => {
        if (score >= 80) return '#4CAF50';
        if (score >= 60) return '#FF9800';
        return '#f44336';
      };

      const getScoreLabel = (score) => {
        if (score >= 80) return 'Excellent';
        if (score >= 60) return 'Good';
        if (score >= 40) return 'Needs Work';
        return 'Poor';
      };

      return (
        <div className="container resume-check">
          <h2 className="page-title">Resume Analysis</h2>

          <div className="resume-input-section">
            <div className="role-selector">
              <label htmlFor="targetRole">Target Role (optional)</label>
              <div className="autocomplete-wrapper">
                <input
                  id="targetRole"
                  type="text"
                  value={targetRole}
                  onChange={(e) => handleRoleInput(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="e.g., Python Backend Developer"
                  className="input role-input"
                />
                {showSuggestions && roleSuggestions.length > 0 && (
                  <div className="suggestions-dropdown">
                    {roleSuggestions.map((role, i) => (
                      <div 
                        key={i} 
                        className="suggestion-item"
                        onClick={() => selectRole(role)}
                      >
                        {role}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span className="hint">Select a target role for personalized keyword matching</span>
            </div>

            <div className="resume-textarea">
              <label htmlFor="resumeText">Paste your resume</label>
              <textarea
                id="resumeText"
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume text here..."
                rows={12}
                className="textarea"
              />
            </div>

            <button 
              className="btn btn-primary"
              onClick={analyzeResume}
              disabled={loading}
            >
              {loading ? 'Analyzing...' : 'Analyze Resume'}
            </button>

            {error && <div className="error-message">{error}</div>}
          </div>

          {analysis && (
            <div className="analysis-results">
              <div className="overall-score">
                <div 
                  className="score-circle"
                  style={{ borderColor: getScoreColor(analysis.overall_score) }}
                >
                  <span className="score-value">{analysis.overall_score}</span>
                  <span className="score-label">{getScoreLabel(analysis.overall_score)}</span>
                </div>
                <p className="score-description">
                  Overall ATS compatibility score based on content, formatting, and keyword optimization
                </p>
              </div>

              <div className="score-breakdown">
                <h3>Score Breakdown</h3>
                <div className="breakdown-grid">
                  {Object.entries(analysis.sections).map(([key, value]) => (
                    <div key={key} className="breakdown-card">
                      <div className="breakdown-header">
                        <span className="breakdown-label">
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                        </span>
                        <span 
                          className="breakdown-score"
                          style={{ color: getScoreColor(value.score) }}
                        >
                          {value.score}
                        </span>
                      </div>
                      <p className="breakdown-feedback">{value.feedback}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="skills-section">
                <div className="detected-skills">
                  <h3>✓ Skills Detected</h3>
                  <div className="skill-tags">
                    {analysis.detected_skills.length > 0 ? (
                      analysis.detected_skills.map((skill, i) => (
                        <span key={i} className="skill-tag detected">{skill}</span>
                      ))
                    ) : (
                      <p className="no-skills">No specific skills detected</p>
                    )}
                  </div>
                </div>

                <div className="missing-skills">
                  <h3>✗ Missing Keywords</h3>
                  {analysis.missing_keywords.technical.length > 0 && (
                    <div className="missing-category">
                      <h4>Technical Skills</h4>
                      <div className="skill-tags">
                        {analysis.missing_keywords.technical.map((skill, i) => (
                          <span key={i} className="skill-tag missing">{skill}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {analysis.missing_keywords.soft_skills.length > 0 && (
                    <div className="missing-category">
                      <h4>Soft Skills</h4>
                      <div className="skill-tags">
                        {analysis.missing_keywords.soft_skills.map((skill, i) => (
                          <span key={i} className="skill-tag missing soft">{skill}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="suggestions-section">
                <h3>💡 Improvement Suggestions</h3>
                <ul className="suggestions-list">
                  {analysis.improvement_suggestions.map((suggestion, i) => (
                    <li key={i}>{suggestion}</li>
                  ))}
                </ul>
              </div>

              <div className="ats-section">
                <h3>ATS Optimization</h3>
                <div className="ats-score">
                  <span>ATS Score: {analysis.ats_optimization.score}/100</span>
                </div>
                {analysis.ats_optimization.issues.length > 0 && (
                  <div className="ats-issues">
                    <h4>Issues Found:</h4>
                    <ul>
                      {analysis.ats_optimization.issues.map((issue, i) => (
                        <li key={i}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysis.ats_optimization.recommendations.length > 0 && (
                  <div className="ats-recommendations">
                    <h4>Recommendations:</h4>
                    <ul>
                      {analysis.ats_optimization.recommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }
    ```
  </action>
  <verify>
    <automated>grep -c "missing_keywords" frontend/src/page/ResumeCheck.jsx && grep -c "analyzeResume" frontend/src/page/ResumeCheck.jsx</automated>
  </verify>
  <done>ResumeCheck shows role selection, detected/missing skills, improvement suggestions</done>
</task>

</tasks>

<verification>
1. /resume/analyze endpoint accepts {text, target_role}
2. Returns structured JSON with detected_skills, missing_keywords, improvement_suggestions
3. Frontend displays role autocomplete dropdown
4. Skills shown as tags: green for detected, red for missing
5. Improvement suggestions displayed as actionable list
</verification>

<success_criteria>
- User can paste resume text (RESM-01)
- User can select target role for keyword matching
- Analysis returns detected skills and missing keywords (RESM-03)
- Actionable improvement suggestions displayed (RESM-02)
- ATS optimization score shown
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundation-core-features/05-PLAN-SUMMARY.md`
</output>
