import { useState, useEffect } from 'react';
import axios from 'axios';
import { TrendingUp, TrendingDown, Minus, Award, Clock, Target, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = "http://127.0.0.1:8000";

function StatCard({ title, value, subtitle, icon: Icon, trend }) {
  return (
    <div className="card-hover group">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-[var(--color-text-muted)] mb-1">{title}</p>
          <p className="text-3xl font-bold">{value}</p>
          {subtitle && <p className="text-xs text-[var(--color-text-muted)] mt-1">{subtitle}</p>}
        </div>
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-accent)]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
          <Icon className="w-6 h-6 text-[var(--color-primary)]" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1 text-sm">
          {trend === 'improving' && <TrendingUp className="w-4 h-4 text-[var(--color-accent)]" />}
          {trend === 'declining' && <TrendingDown className="w-4 h-4 text-[var(--color-danger)]" />}
          {trend === 'stable' && <Minus className="w-4 h-4 text-[var(--color-text-muted)]" />}
          <span className="text-[var(--color-text-muted)] capitalize">{trend}</span>
        </div>
      )}
    </div>
  );
}

function ImprovementCard({ area, score, suggestion }) {
  const getScoreColor = (s) => {
    if (s >= 8) return 'text-[var(--color-accent)]';
    if (s >= 6) return 'text-[var(--color-warning)]';
    return 'text-[var(--color-danger)]';
  };

  return (
    <div className="bg-[var(--color-surface)] rounded-lg p-4 border border-[var(--color-border)]">
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium">{area}</span>
        <span className={`text-lg font-bold ${getScoreColor(score)}`}>{score}/10</span>
      </div>
      <p className="text-sm text-[var(--color-text-muted)]">{suggestion}</p>
    </div>
  );
}

function HistoryItem({ item, onClick }) {
  const date = new Date(item.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div 
      onClick={() => onClick(item)}
      className="p-4 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] cursor-pointer transition-all hover:shadow-md"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium">{item.role}</span>
        {item.avg_score && (
          <span className="badge-primary">{Math.round(item.avg_score)}%</span>
        )}
      </div>
      <div className="flex items-center gap-4 text-sm text-[var(--color-text-muted)]">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {date}
        </span>
        <span>{item.total_questions || 0} questions</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [improvements, setImprovements] = useState([]);
  const [stats, setStats] = useState({
    totalInterviews: 0,
    avgScore: 0,
    bestScore: 0,
    recentTrend: 'stable'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      try {
        const historyRes = await axios.get(`${API_URL}/interviews/history`, { headers });
        const historyData = historyRes.data.history || [];
        setHistory(historyData);
        calculateStats(historyData);
      } catch (e) {
        console.log("History not available:", e);
      }

      try {
        const overviewRes = await axios.get(`${API_URL}/analytics/${user?.id}/overview`, { headers });
        setAnalytics(overviewRes.data);
      } catch (e) {
        console.log("Analytics not available:", e);
      }

      try {
        const improvementsRes = await axios.get(`${API_URL}/analytics/${user?.id}/improvements`, { headers });
        setImprovements(improvementsRes.data.improvements || []);
      } catch (e) {
        console.log("Improvements not available:", e);
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (historyData) => {
    const completed = historyData.filter(s => s.status === 'completed' && s.avg_score !== null);
    
    if (completed.length > 0) {
      const scores = completed.map(s => s.avg_score);
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      const best = Math.max(...scores);
      
      let trend = 'stable';
      if (scores.length >= 4) {
        const recent = scores.slice(-3);
        const previous = scores.slice(-6, -3);
        if (previous.length > 0) {
          const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
          const previousAvg = previous.reduce((a, b) => a + b, 0) / previous.length;
          if (recentAvg - previousAvg > 10) trend = 'improving';
          else if (previousAvg - recentAvg > 10) trend = 'declining';
        }
      }

      setStats({
        totalInterviews: completed.length,
        avgScore: Math.round(avg),
        bestScore: Math.round(best),
        recentTrend: trend
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-background)]">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-[var(--color-primary)] border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-[var(--color-text-muted)]">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="heading-2 mb-2">Welcome back, {user?.email?.split('@')[0] || 'Practitioner'}!</h1>
          <p className="text-muted">Track your progress and keep improving</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total Interviews" 
            value={stats.totalInterviews} 
            subtitle="completed"
            icon={Target}
          />
          <StatCard 
            title="Average Score" 
            value={`${stats.avgScore}%`} 
            subtitle="out of 100"
            icon={Award}
            trend={stats.recentTrend}
          />
          <StatCard 
            title="Best Score" 
            value={`${stats.bestScore}%`} 
            subtitle="personal best"
            icon={Zap}
          />
          {analytics?.practice_days > 0 && (
            <StatCard 
              title="Practice Days" 
              value={analytics.practice_days} 
              subtitle="days active"
              icon={Clock}
            />
          )}
        </div>

        {improvements.length > 0 && (
          <div className="mb-8">
            <h2 className="heading-3 mb-4">Areas to Improve</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {improvements.map((imp, i) => (
                <ImprovementCard 
                  key={i}
                  area={imp.area}
                  score={imp.avg_score}
                  suggestion={imp.suggestion}
                />
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="heading-3 mb-4">Recent Interviews</h3>
            {history.length > 0 ? (
              <div className="space-y-3">
                {history.slice(0, 5).map((item) => (
                  <HistoryItem key={item.id} item={item} onClick={() => {}} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-[var(--color-text-muted)]">
                <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No interviews yet</p>
                <p className="text-sm mt-1">Start practicing to see your history here</p>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="heading-3 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <a href="/mock" className="block p-4 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:shadow-md transition-all">
                <div className="font-medium mb-1">Start Mock Interview</div>
                <p className="text-sm text-[var(--color-text-muted)]">Practice with AI-powered questions</p>
              </a>
              <a href="/resume" className="block p-4 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:shadow-md transition-all">
                <div className="font-medium mb-1">Analyze Resume</div>
                <p className="text-sm text-[var(--color-text-muted)]">Get ATS optimization tips</p>
              </a>
              <a href="/coding" className="block p-4 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:shadow-md transition-all">
                <div className="font-medium mb-1">Coding Challenge</div>
                <p className="text-sm text-[var(--color-text-muted)]">Practice technical problems</p>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
