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
          {session.questions && session.questions.map((q, i) => {
            const eval_ = session.evaluations ? session.evaluations.find(e => {
              return true;
            }) : null;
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