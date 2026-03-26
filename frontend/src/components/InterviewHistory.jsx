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