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