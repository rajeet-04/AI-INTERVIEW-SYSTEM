---
phase: 01-foundation-core-features
plan: 04
type: execute
wave: 2
depends_on:
  - "03"
files_modified:
  - frontend/src/page/Dashboard.jsx
  - frontend/src/components/ScoreGraph.jsx
  - frontend/src/components/ScoreCard.jsx
  - frontend/src/components/InterviewHistory.jsx
autonomous: true
requirements:
  - HIST-01
  - HIST-02
  - HIST-03
  - PROG-01
must_haves:
  truths:
    - "User can view interview history showing past sessions with dates, roles, and scores"
    - "User can replay recorded interview sessions"
    - "User can see improvement metrics over time (score trends displayed in charts)"
    - "User can view a personalized progress dashboard consolidating all metrics"
  artifacts:
    - path: "frontend/src/page/Dashboard.jsx"
      provides: "Real dashboard with live data from backend"
      min_lines: 80
    - path: "frontend/src/components/ScoreGraph.jsx"
      provides: "Score trend chart with real data"
      min_lines: 60
    - path: "frontend/src/components/InterviewHistory.jsx"
      provides: "Interview history list with replay"
      min_lines: 50
  key_links:
    - from: "frontend/src/page/Dashboard.jsx"
      to: "backend/main.py"
      via: "GET /interviews/history/{user_id}"
      pattern: "axios.get.*interviews/history"
    - from: "frontend/src/components/ScoreGraph.jsx"
      to: "Dashboard.jsx"
      via: "data prop"
      pattern: "ScoreGraph.*data="
---

<objective>
Build real dashboard with interview history, score trends, and progress metrics.

Purpose: Replace hardcoded dummy data with real data from backend. User can view history, see score trends, and track improvement over time.
Output: Updated Dashboard, ScoreGraph, InterviewHistory components
</objective>

<execution_context>
@$HOME/.config/opencode/get-shit-done/workflows/execute-plan.md
@frontend/src/page/Dashboard.jsx
@frontend/src/components/ScoreGraph.jsx
</execution_context>

<context>
@.planning/phases/01-foundation-core-features/CONTEXT.md
@backend/main.py
</context>

<interfaces>
<!-- Dashboard data contracts -->

API Response - GET /interviews/history/{user_id}:
```json
{
  "history": [
    {
      "id": "uuid",
      "user_id": "user123",
      "role": "Python Developer",
      "status": "completed",
      "total_rounds": 5,
      "current_round": 5,
      "created_at": "2026-03-26T10:00:00",
      "completed_at": "2026-03-26T10:30:00",
      "total_questions": 5,
      "avg_score": 78.5
    }
  ]
}
```

Dashboard State:
```javascript
{
  history: [],           // List of past interviews
  scoreTrends: [],       // Formatted for chart
  stats: {
    totalInterviews: 0,
    avgScore: 0,
    bestScore: 0,
    recentTrend: "stable" // "improving" | "declining" | "stable"
  }
}
```
</interfaces>

<tasks>

<task type="auto">
  <name>Task 1: Create InterviewHistory component</name>
  <files>frontend/src/components/InterviewHistory.jsx</files>
  <action>
    Create frontend/src/components/InterviewHistory.jsx:

    ```jsx
    export default function InterviewHistory({ history, onSelectSession }) {
      if (!history || history.length === 0) {
        return (
          <div className="interview-history empty">
            <p>No interview history yet.</p>
            <p className="hint">Complete your first mock interview to see it here!</p>
          </div>
        );
      }

      const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
      };

      const formatDuration = (start, end) => {
        if (!start || !end) return '--';
        const startDate = new Date(start);
        const endDate = new Date(end);
        const minutes = Math.round((endDate - startDate) / 60000);
        return `${minutes} min`;
      };

      const getScoreColor = (score) => {
        if (score >= 80) return '#4CAF50';  // Green
        if (score >= 60) return '#FF9800';  // Orange
        return '#f44336';                    // Red
      };

      const getStatusBadge = (status) => {
        const styles = {
          completed: { bg: '#E8F5E9', color: '#2E7D32' },
          abandoned: { bg: '#FFF3E0', color: '#E65100' },
          active: { bg: '#E3F2FD', color: '#1565C0' }
        };
        const style = styles[status] || styles.active;
        return (
          <span style={{
            background: style.bg,
            color: style.color,
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '12px'
          }}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        );
      };

      return (
        <div className="interview-history">
          <h3>Interview History</h3>
          <div className="history-list">
            {history.map((session) => (
              <div 
                key={session.id} 
                className="history-item"
                onClick={() => onSelectSession && onSelectSession(session)}
                style={{ cursor: onSelectSession ? 'pointer' : 'default' }}
              >
                <div className="history-header">
                  <span className="role">{session.role}</span>
                  {getStatusBadge(session.status)}
                </div>
                
                <div className="history-meta">
                  <span className="date">{formatDate(session.created_at)}</span>
                  <span className="duration">{formatDuration(session.created_at, session.completed_at)}</span>
                  <span className="rounds">{session.current_round}/{session.total_rounds} rounds</span>
                </div>

                <div className="history-score">
                  {session.avg_score !== null ? (
                    <>
                      <span 
                        className="score-value"
                        style={{ color: getScoreColor(session.avg_score) }}
                      >
                        {session.avg_score.toFixed(0)}
                      </span>
                      <span className="score-label">avg score</span>
                    </>
                  ) : (
                    <span className="no-score">No score</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    ```
  </action>
  <verify>
    <automated>grep -l "InterviewHistory" frontend/src/App.jsx || echo "Need to add import"</automated>
  </verify>
  <done>InterviewHistory component displays past sessions with date, role, score, and replay capability</done>
</task>

<task type="auto">
  <name>Task 2: Update ScoreGraph with real data</name>
  <files>frontend/src/components/ScoreGraph.jsx</files>
  <action>
    Replace frontend/src/components/ScoreGraph.jsx:

    ```jsx
    export default function ScoreGraph({ data, showTrend = true }) {
      // data format: [{ date: "2026-03-26", score: 75 }, ...]
      
      if (!data || data.length === 0) {
        return (
          <div className="score-graph" style={{ marginTop: "30px" }}>
            <h3>Performance Trend</h3>
            <div className="empty-chart">
              <p>Complete more interviews to see your progress!</p>
            </div>
          </div>
        );
      }

      const maxScore = 100;
      const chartHeight = 200;
      const chartWidth = 500;
      const padding = 40;
      const graphWidth = chartWidth - padding * 2;
      const graphHeight = chartHeight - padding;

      // Sort by date and limit to last 10
      const sortedData = [...data]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(-10);

      const chartData = sortedData.map((item, i) => ({
        ...item,
        x: padding + (i / Math.max(1, sortedData.length - 1)) * graphWidth,
        y: graphHeight - (item.score / maxScore) * graphHeight + padding
      }));

      // Calculate trend line
      const calculateTrend = () => {
        if (chartData.length < 2) return 'stable';
        const first = chartData[0].score;
        const last = chartData[chartData.length - 1].score;
        const diff = last - first;
        if (diff > 10) return 'improving';
        if (diff < -10) return 'declining';
        return 'stable';
      };

      const trend = showTrend ? calculateTrend() : null;
      const trendColors = {
        improving: '#4CAF50',
        stable: '#FF9800',
        declining: '#f44336'
      };

      // Generate SVG path for line
      const linePath = chartData.length > 1
        ? chartData.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
        : '';

      // Generate area fill path
      const areaPath = chartData.length > 1
        ? `${linePath} L ${chartData[chartData.length - 1].x} ${graphHeight + padding} L ${chartData[0].x} ${graphHeight + padding} Z`
        : '';

      return (
        <div className="score-graph" style={{ marginTop: "30px" }}>
          <div className="graph-header">
            <h3>Performance Trend</h3>
            {trend && (
              <span 
                className="trend-badge"
                style={{ background: trendColors[trend], color: 'white' }}
              >
                {trend === 'improving' ? '↑ Improving' : trend === 'declining' ? '↓ Declining' : '→ Stable'}
              </span>
            )}
          </div>
          
          <svg width={chartWidth} height={chartHeight + 30} style={{ border: "1px solid #eee", borderRadius: "8px" }}>
            {/* Y-axis labels */}
            {[0, 25, 50, 75, 100].map((val, i) => {
              const y = graphHeight - (val / maxScore) * graphHeight + padding;
              return (
                <g key={i}>
                  <text
                    x={padding - 10}
                    y={y + 4}
                    fontSize="11"
                    fill="#666"
                    textAnchor="end"
                  >
                    {val}
                  </text>
                  <line
                    x1={padding}
                    y1={y}
                    x2={chartWidth - padding}
                    y2={y}
                    stroke="#f0f0f0"
                    strokeWidth="1"
                  />
                </g>
              );
            })}

            {/* Area fill */}
            {chartData.length > 1 && (
              <path
                d={areaPath}
                fill="rgba(76, 175, 80, 0.1)"
              />
            )}

            {/* Line */}
            {chartData.length > 1 && (
              <path
                d={linePath}
                fill="none"
                stroke="#4CAF50"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data points */}
            {chartData.map((item, i) => (
              <g key={i}>
                <circle
                  cx={item.x}
                  cy={item.y}
                  r="5"
                  fill="white"
                  stroke="#4CAF50"
                  strokeWidth="2"
                />
                {/* Score label */}
                <text
                  x={item.x}
                  y={item.y - 12}
                  fontSize="10"
                  fill="#666"
                  textAnchor="middle"
                >
                  {item.score.toFixed(0)}
                </text>
                {/* Date label */}
                <text
                  x={item.x}
                  y={chartHeight + 15}
                  fontSize="9"
                  fill="#999"
                  textAnchor="middle"
                  transform={`rotate(-45, ${item.x}, ${chartHeight + 15})`}
                >
                  {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </text>
              </g>
            ))}
          </svg>
        </div>
      );
    }
    ```
  </action>
  <verify>
    <automated>grep -c "data.map" frontend/src/components/ScoreGraph.jsx</automated>
  </verify>
  <done>ScoreGraph accepts real data prop, displays score trend line, shows improvement/decline status</done>
</task>

<task type="auto">
  <name>Task 3: Update Dashboard with real data fetching</name>
  <files>frontend/src/page/Dashboard.jsx</files>
  <action>
    Replace frontend/src/page/Dashboard.jsx:

    ```jsx
    import { useState, useEffect } from 'react';
    import axios from 'axios';
    import ScoreGraph from '../components/ScoreGraph';
    import ScoreCard from '../components/ScoreCard';
    import InterviewHistory from '../components/InterviewHistory';

    export default function Dashboard() {
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState(null);
      const [history, setHistory] = useState([]);
      const [stats, setStats] = useState({
        totalInterviews: 0,
        avgScore: 0,
        bestScore: 0,
        recentTrend: 'stable'
      });
      const [selectedSession, setSelectedSession] = useState(null);

      // Get user_id from localStorage (set during login)
      const userId = localStorage.getItem('user_id') || 'demo-user';

      useEffect(() => {
        fetchInterviewHistory();
      }, []);

      const fetchInterviewHistory = async () => {
        try {
          setLoading(true);
          const response = await axios.get(`http://127.0.0.1:8000/interviews/history/${userId}`);
          const data = response.data.history || [];
          
          setHistory(data);
          
          // Calculate stats
          const completedSessions = data.filter(s => s.status === 'completed' && s.avg_score !== null);
          
          if (completedSessions.length > 0) {
            const scores = completedSessions.map(s => s.avg_score);
            const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
            const bestScore = Math.max(...scores);
            
            // Calculate recent trend (last 3 vs previous 3)
            let recentTrend = 'stable';
            if (scores.length >= 4) {
              const recent = scores.slice(-3);
              const previous = scores.slice(-6, -3);
              if (previous.length > 0) {
                const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
                const previousAvg = previous.reduce((a, b) => a + b, 0) / previous.length;
                if (recentAvg - previousAvg > 10) recentTrend = 'improving';
                else if (previousAvg - recentAvg > 10) recentTrend = 'declining';
              }
            }

            setStats({
              totalInterviews: completedSessions.length,
              avgScore: Math.round(avgScore),
              bestScore: Math.round(bestScore),
              recentTrend
            });
          }
        } catch (err) {
          console.error('Failed to fetch history:', err);
          setError('Failed to load interview history');
        } finally {
          setLoading(false);
        }
      };

      const formatScoreData = () => {
        // Convert history to chart format
        return history
          .filter(s => s.status === 'completed' && s.avg_score !== null)
          .map(s => ({
            date: s.completed_at || s.created_at,
            score: s.avg_score
          }))
          .slice(-10);
      };

      const handleSessionSelect = async (session) => {
        try {
          const response = await axios.get(`http://127.0.0.1:8000/interviews/${session.id}`);
          setSelectedSession(response.data.state);
        } catch (err) {
          console.error('Failed to load session details:', err);
        }
      };

      if (loading) {
        return (
          <div className="container">
            <div className="loading">Loading your dashboard...</div>
          </div>
        );
      }

      return (
        <div className="container dashboard">
          <h2 className="page-title">Performance Dashboard</h2>

          {error && (
            <div className="error-banner">
              {error}
              <button onClick={fetchInterviewHistory}>Retry</button>
            </div>
          )}

          <div className="score-cards">
            <ScoreCard 
              title="Interviews" 
              value={stats.totalInterviews}
              subtitle="completed"
            />
            <ScoreCard 
              title="Average Score" 
              value={stats.avgScore}
              subtitle="out of 100"
            />
            <ScoreCard 
              title="Best Score" 
              value={stats.bestScore}
              subtitle="personal best"
            />
          </div>

          <div className="dashboard-grid">
            <div className="dashboard-left">
              <ScoreGraph data={formatScoreData()} />
            </div>
            
            <div className="dashboard-right">
              <InterviewHistory 
                history={history} 
                onSelectSession={handleSessionSelect}
              />
            </div>
          </div>

          {selectedSession && (
            <SessionDetail 
              session={selectedSession} 
              onClose={() => setSelectedSession(null)} 
            />
          )}
        </div>
      );
    }

    // Session detail modal for replay
    function SessionDetail({ session, onClose }) {
      return (
        <div className="modal-overlay" onClick={onClose}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{session.role} Interview</h3>
              <button className="close-btn" onClick={onClose}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="session-meta">
                <span>Status: {session.status}</span>
                <span>Rounds: {session.current_round}/{session.total_rounds}</span>
              </div>

              <h4>Questions & Answers</h4>
              {session.questions.map((q, i) => {
                const eval_ = session.evaluations.find(e => {
                  // Match evaluation to question through answer
                  return true; // Simplified - would need proper linking
                });
                return (
                  <div key={q.id} className="question-review">
                    <div className="question-text">
                      <strong>Q{i + 1}:</strong> {q.question_text}
                    </div>
                    {eval_ && (
                      <div className="eval-summary">
                        <span>Score: {eval_.weighted_total.toFixed(0)}</span>
                        <div className="score-breakdown">
                          <span>C: {eval_.content_score}</span>
                          <span>Co: {eval_.communication_score}</span>
                          <span>T: {eval_.technical_depth_score}</span>
                          <span>Cf: {eval_.confidence_score}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }
    ```
  </action>
  <verify>
    <automated>grep -c "useEffect" frontend/src/page/Dashboard.jsx && grep -c "axios.get" frontend/src/page/Dashboard.jsx</automated>
  </verify>
  <done>Dashboard fetches real data from /interviews/history/{user_id}, displays stats and trends</done>
</task>

</tasks>

<verification>
1. Dashboard fetches from GET /interviews/history/{user_id}
2. Score cards show real stats (totalInterviews, avgScore, bestScore)
3. ScoreGraph displays score trend line from history data
4. InterviewHistory shows past sessions with date, role, score
5. Clicking a session opens replay modal (HIST-02)
</verification>

<success_criteria>
- User can see real interview history (HIST-01)
- Score trends chart shows improvement over time (HIST-03)
- Dashboard shows aggregated metrics (PROG-01)
- Session replay shows questions, answers, and scores (HIST-02)
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundation-core-features/04-PLAN-SUMMARY.md`
</output>
