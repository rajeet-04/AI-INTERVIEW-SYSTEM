import { useState, useEffect } from 'react';
import axios from 'axios';
import ScoreGraph from '../components/ScoreGraph';
import ScoreCard from '../components/ScoreCard';
import InterviewHistory from '../components/InterviewHistory';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [voiceAnalytics, setVoiceAnalytics] = useState(null);
  const [improvements, setImprovements] = useState([]);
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
    fetchAllData();
  }, [userId]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      
      // Fetch interview history
      const historyRes = await axios.get(`http://127.0.0.1:8000/interviews/history/${userId}`);
      const historyData = historyRes.data.history || [];
      setHistory(historyData);
      
      // Fetch analytics overview
      try {
        const overviewRes = await axios.get(`http://127.0.0.1:8000/analytics/${userId}/overview`);
        setAnalytics(overviewRes.data);
      } catch (e) {
        console.log("Analytics not available:", e);
      }
      
      // Fetch voice analytics
      try {
        const voiceRes = await axios.get(`http://127.0.0.1:8000/analytics/${userId}/voice`);
        setVoiceAnalytics(voiceRes.data);
      } catch (e) {
        console.log("Voice analytics not available:", e);
      }
      
      // Fetch improvement suggestions
      try {
        const improvementsRes = await axios.get(`http://127.0.0.1:8000/analytics/${userId}/improvements`);
        setImprovements(improvementsRes.data.improvements || []);
      } catch (e) {
        console.log("Improvements not available:", e);
      }
      
      // Calculate stats from history
      const completedSessions = historyData.filter(s => s.status === 'completed' && s.avg_score !== null);
      
      if (completedSessions.length > 0) {
        const scores = completedSessions.map(s => s.avg_score);
        const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
        const bestScore = Math.max(...scores);
        
        // Calculate recent trend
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
      } else if (analytics) {
        // Use analytics data if no history
        setStats({
          totalInterviews: analytics.total_interviews || 0,
          avgScore: Math.round(analytics.average_score || 0),
          bestScore: Math.round(analytics.best_score || 0),
          recentTrend: 'stable'
        });
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatScoreData = () => {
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
          <button onClick={fetchAllData}>Retry</button>
        </div>
      )}

      {/* Stats Cards */}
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
        {analytics && (
          <ScoreCard 
            title="Practice Days" 
            value={analytics.practice_days || 0}
            subtitle="days active"
          />
        )}
      </div>

      {/* Voice Performance Section */}
      {voiceAnalytics && voiceAnalytics.total_sessions > 0 && (
        <div className="voice-analytics-section">
          <h3>Voice Interview Performance</h3>
          <div className="voice-stats-grid">
            <div className="voice-stat-card">
              <span className="voice-stat-value">{voiceAnalytics.total_sessions}</span>
              <span className="voice-stat-label">Voice Sessions</span>
            </div>
            <div className="voice-stat-card">
              <span className="voice-stat-value">{voiceAnalytics.total_duration_minutes}</span>
              <span className="voice-stat-label">Minutes Practiced</span>
            </div>
            <div className="voice-stat-card">
              <span className="voice-stat-value">{voiceAnalytics.average_words_per_session}</span>
              <span className="voice-stat-label">Avg Words/Session</span>
            </div>
            <div className="voice-stat-card">
              <span className="voice-stat-value">{voiceAnalytics.average_latency_ms}ms</span>
              <span className="voice-stat-label">Avg Latency</span>
            </div>
          </div>
        </div>
      )}

      {/* Improvement Suggestions */}
      {improvements.length > 0 && (
        <div className="improvements-section">
          <h3>Improvement Areas</h3>
          <div className="improvements-list">
            {improvements.map((imp, i) => (
              <div key={i} className="improvement-card">
                <div className="improvement-header">
                  <span className="improvement-area">{imp.area}</span>
                  <span className="improvement-score">{imp.avg_score}/10</span>
                </div>
                <p className="improvement-suggestion">{imp.suggestion}</p>
              </div>
            ))}
          </div>
        </div>
      )}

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

      <style>{`
        .page-title {
          margin-bottom: 24px;
          color: #1e293b;
        }

        .score-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .voice-analytics-section {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 24px;
          color: white;
        }

        .voice-analytics-section h3 {
          margin: 0 0 16px 0;
          font-size: 18px;
        }

        .voice-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
          gap: 16px;
        }

        .voice-stat-card {
          background: rgba(255, 255, 255, 0.15);
          border-radius: 12px;
          padding: 16px;
          text-align: center;
        }

        .voice-stat-value {
          display: block;
          font-size: 28px;
          font-weight: 700;
        }

        .voice-stat-label {
          display: block;
          font-size: 12px;
          opacity: 0.9;
          margin-top: 4px;
        }

        .improvements-section {
          background: #f8fafc;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 24px;
        }

        .improvements-section h3 {
          margin: 0 0 16px 0;
          font-size: 18px;
          color: #1e293b;
        }

        .improvements-list {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 16px;
        }

        .improvement-card {
          background: white;
          border-radius: 12px;
          padding: 16px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
        }

        .improvement-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .improvement-area {
          font-weight: 600;
          color: #1e293b;
        }

        .improvement-score {
          background: #fef3c7;
          color: #92400e;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
        }

        .improvement-suggestion {
          margin: 0;
          font-size: 14px;
          color: #64748b;
          line-height: 1.5;
        }

        .dashboard-grid {
          display: grid;
          grid-template-columns: 1fr 400px;
          gap: 24px;
        }

        @media (max-width: 900px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }

        .dashboard-left,
        .dashboard-right {
          min-width: 0;
        }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .modal-content {
          background: white;
          border-radius: 16px;
          max-width: 600px;
          width: 90%;
          max-height: 80vh;
          overflow-y: auto;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px;
          border-bottom: 1px solid #e2e8f0;
        }

        .modal-header h3 {
          margin: 0;
        }

        .close-btn {
          width: 32px;
          height: 32px;
          border: none;
          background: #f1f5f9;
          border-radius: 50%;
          cursor: pointer;
          font-size: 20px;
        }

        .modal-body {
          padding: 20px;
        }

        .session-meta {
          display: flex;
          gap: 16px;
          margin-bottom: 16px;
          color: #64748b;
        }

        .question-review {
          padding: 16px;
          background: #f8fafc;
          border-radius: 12px;
          margin-bottom: 12px;
        }

        .question-text {
          margin-bottom: 8px;
        }

        .eval-summary {
          display: flex;
          gap: 12px;
          align-items: center;
        }

        .score-breakdown {
          display: flex;
          gap: 8px;
          font-size: 12px;
          color: #64748b;
        }
      `}</style>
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
          {session.questions && session.questions.map((q, i) => {
            const eval_ = session.evaluations ? session.evaluations.find(e => true) : null;
            return (
              <div key={q.id} className="question-review">
                <div className="question-text">
                  <strong>Q{i + 1}:</strong> {q.question_text}
                </div>
                {eval_ && (
                  <div className="eval-summary">
                    <span>Score: {eval_.weighted_total ? eval_.weighted_total.toFixed(0) : 'N/A'}</span>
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
