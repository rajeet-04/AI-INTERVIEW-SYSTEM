import { useState, useRef } from "react";
import axios from "axios";
import { FileText, Upload, Search, CheckCircle, XCircle, AlertCircle, Loader2, X } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function ResumeCheck() {
  const [resumeText, setResumeText] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleRoleInput = async (value) => {
    setTargetRole(value);
    setShowSuggestions(true);

    if (value.length >= 2) {
      try {
        const response = await axios.get(`${API_URL}/resume/roles?q=${encodeURIComponent(value)}`);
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

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = [".pdf", ".docx", ".doc", ".txt"];
      const fileExt = "." + file.name.split(".").pop().toLowerCase();

      if (!allowedTypes.includes(fileExt)) {
        setError("Please upload a PDF, DOCX, or TXT file");
        return;
      }

      setUploadedFile(file);
      setError(null);

      if (fileExt === ".txt") {
        const reader = new FileReader();
        reader.onload = (e) => {
          setResumeText(e.target.result);
        };
        reader.readAsText(file);
      }
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    setResumeText("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const analyzeResume = async () => {
    if (!resumeText.trim() && !uploadedFile) {
      setError("Please paste your resume text or upload a file");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let response;

      if (uploadedFile) {
        const formData = new FormData();
        formData.append("file", uploadedFile);
        if (targetRole) {
          formData.append("target_role", targetRole);
        }

        response = await axios.post(`${API_URL}/resume/upload`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        response = await axios.post(`${API_URL}/resume/analyze`, {
          text: resumeText,
          target_role: targetRole || null,
        });
      }

      setAnalysis(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to analyze resume. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return "text-[var(--color-accent)]";
    if (score >= 60) return "text-[var(--color-warning)]";
    return "text-[var(--color-danger)]";
  };

  const getScoreBg = (score) => {
    if (score >= 80) return "bg-[var(--color-accent)]/10 border-[var(--color-accent)]/20";
    if (score >= 60) return "bg-[var(--color-warning)]/10 border-[var(--color-warning)]/20";
    return "bg-[var(--color-danger)]/10 border-[var(--color-danger)]/20";
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="heading-2 mb-2">Resume Analysis</h1>
          <p className="text-muted">Upload your resume or paste text for ATS optimization</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="heading-3 mb-4">Your Resume</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Target Role (optional)</label>
              <div className="relative">
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => handleRoleInput(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="e.g., Python Backend Developer"
                  className="input"
                />
                {showSuggestions && roleSuggestions.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {roleSuggestions.map((role, i) => (
                      <button
                        key={i}
                        onClick={() => selectRole(role)}
                        className="w-full text-left px-4 py-2 hover:bg-[var(--color-surface-light)] transition-colors"
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Select a role for personalized keyword matching</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Upload File</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt"
                onChange={handleFileUpload}
                className="hidden"
                id="resume-upload"
              />
              {!uploadedFile ? (
                <label
                  htmlFor="resume-upload"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-[var(--color-border)] rounded-lg cursor-pointer hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 transition-all"
                >
                  <Upload className="w-8 h-8 text-[var(--color-text-muted)] mb-2" />
                  <span className="text-sm text-[var(--color-text-muted)]">Click to upload PDF, DOCX, or TXT</span>
                </label>
              ) : (
                <div className="flex items-center justify-between p-3 bg-[var(--color-surface)] rounded-lg border border-[var(--color-border)]">
                  <div className="flex items-center gap-3">
                    <FileText className="w-8 h-8 text-[var(--color-primary)]" />
                    <div>
                      <p className="font-medium">{uploadedFile.name}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{(uploadedFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <button onClick={removeFile} className="p-2 hover:bg-[var(--color-surface-light)] rounded-lg">
                    <X className="w-5 h-5 text-[var(--color-text-muted)]" />
                  </button>
                </div>
              )}
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Or paste your resume</label>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume text here..."
                rows={12}
                className="input resize-none"
              />
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-[var(--color-danger)]/10 border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <button
              onClick={analyzeResume}
              disabled={loading || (!resumeText.trim() && !uploadedFile)}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Analyze Resume
                </>
              )}
            </button>
          </div>

          <div className="card">
            <h3 className="heading-3 mb-4">Analysis Results</h3>

            {analysis ? (
              <div className="space-y-6">
                <div className={`text-center p-6 rounded-xl border ${getScoreBg(analysis.overall_score)}`}>
                  <div className={`text-5xl font-bold ${getScoreColor(analysis.overall_score)} mb-2`}>
                    {analysis.overall_score}
                  </div>
                  <div className="text-[var(--color-text-muted)]">Overall ATS Score</div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Score Breakdown</h4>
                  <div className="space-y-2">
                    {Object.entries(analysis.sections).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between p-3 bg-[var(--color-surface)] rounded-lg">
                        <span className="capitalize">{key}</span>
                        <span className={`font-bold ${getScoreColor(value.score)}`}>{value.score}/100</span>
                      </div>
                    ))}
                  </div>
                </div>

                {analysis.detected_skills?.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-[var(--color-accent)]" />
                      Skills Detected
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {analysis.detected_skills.map((skill, i) => (
                        <span key={i} className="badge-primary">{skill}</span>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.missing_keywords?.technical?.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-[var(--color-danger)]" />
                      Missing Keywords
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {analysis.missing_keywords.technical.map((skill, i) => (
                        <span key={i} className="badge-danger">{skill}</span>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.improvement_suggestions?.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-3">Improvement Suggestions</h4>
                    <ul className="space-y-2">
                      {analysis.improvement_suggestions.map((suggestion, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-[var(--color-text-muted)]">
                          <ArrowRight className="w-4 h-4 mt-0.5 text-[var(--color-primary)]" />
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-[var(--color-text-muted)]">
                <FileText className="w-12 h-12 mb-4 opacity-50" />
                <p>Upload a resume or paste text to see results</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ArrowRight({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );
}
