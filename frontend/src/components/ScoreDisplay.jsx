import { useState } from "react"

/**
 * Score Display Component
 * 
 * Shows per-question scores after each answer.
 * Provides dimension breakdown with visual feedback.
 * 
 * Features:
 * - Color-coded scores (green/yellow/red)
 * - Dimension breakdown (Content, Communication, Technical, Confidence)
 * - Animated score reveal
 * - Comparison with previous scores
 */
export default function ScoreDisplay({ score, previousScores = null, onDismiss }) {
  const [showDetails, setShowDetails] = useState(false)

  if (!score) return null

  const dimensions = [
    { key: "content", label: "Content Quality", weight: "30%" },
    { key: "communication", label: "Communication", weight: "25%" },
    { key: "technical", label: "Technical Depth", weight: "25%" },
    { key: "confidence", label: "Confidence", weight: "20%" }
  ]

  const getScoreColor = (value) => {
    if (value >= 7) return "#22c55e" // green
    if (value >= 5) return "#eab308" // yellow
    return "#ef4444" // red
  }

  const getScoreLabel = (value) => {
    if (value >= 8) return "Excellent"
    if (value >= 6) return "Good"
    if (value >= 4) return "Average"
    return "Needs Work"
  }

  const overallScore = Math.round(
    (score.content * 0.3 +
      score.communication * 0.25 +
      score.technical * 0.25 +
      score.confidence * 0.2) * 10
  ) / 10

  return (
    <div className="score-display-container">
      <div className="score-header">
        <span className="score-icon">📊</span>
        <h3>Your Answer Score</h3>
        <button 
          className="dismiss-btn" 
          onClick={onDismiss}
          aria-label="Dismiss scores"
        >
          ×
        </button>
      </div>

      <div className="score-overview">
        <div className="overall-score" style={{ borderColor: getScoreColor(overallScore) }}>
          <span className="score-value" style={{ color: getScoreColor(overallScore) }}>
            {overallScore.toFixed(1)}
          </span>
          <span className="score-label">Overall</span>
        </div>
        
        <div className="score-badges">
          {score.content >= 7 && <span className="badge badge-success">Strong Content</span>}
          {score.confidence >= 7 && <span className="badge badge-success">Confident</span>}
          {score.communication >= 7 && <span className="badge badge-success">Clear</span>}
          {score.technical >= 7 && <span className="badge badge-success">Technical</span>}
        </div>
      </div>

      <div className="dimension-scores">
        {dimensions.map((dim) => (
          <div key={dim.key} className="dimension-row">
            <div className="dimension-info">
              <span className="dimension-label">{dim.label}</span>
              <span className="dimension-weight">{dim.weight}</span>
            </div>
            <div className="dimension-score-row">
              <div className="score-bar-container">
                <div 
                  className="score-bar"
                  style={{ 
                    width: `${score[dim.key] * 10}%`,
                    backgroundColor: getScoreColor(score[dim.key])
                  }}
                />
              </div>
              <span 
                className="score-number"
                style={{ color: getScoreColor(score[dim.key]) }}
              >
                {score[dim.key]}/10
              </span>
            </div>
            <span className="score-status" style={{ color: getScoreColor(score[dim.key]) }}>
              {getScoreLabel(score[dim.key])}
            </span>
          </div>
        ))}
      </div>

      <button 
        className="details-toggle"
        onClick={() => setShowDetails(!showDetails)}
      >
        {showDetails ? "Hide Details" : "Show Details"}
      </button>

      {showDetails && (
        <div className="score-details">
          <h4>How to Improve</h4>
          <ul>
            {score.content < 7 && (
              <li>Add more specific examples and quantifiable results to your answers</li>
            )}
            {score.communication < 7 && (
              <li>Practice structuring your responses with clear beginnings, middles, and ends</li>
            )}
            {score.technical < 7 && (
              <li>Deepen your technical knowledge with more detailed explanations</li>
            )}
            {score.confidence < 7 && (
              <li>Reduce filler words and pause more deliberately to gather your thoughts</li>
            )}
            {score.content >= 7 && score.communication >= 7 && 
             score.technical >= 7 && score.confidence >= 7 && (
              <li>Great job! Keep practicing to maintain your performance level</li>
            )}
          </ul>
        </div>
      )}

      <style>{`
        .score-display-container {
          background: white;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
          animation: slideIn 0.3s ease-out;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .score-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 16px;
        }

        .score-icon {
          font-size: 20px;
        }

        .score-header h3 {
          flex: 1;
          margin: 0;
          font-size: 18px;
          font-weight: 600;
        }

        .dismiss-btn {
          width: 28px;
          height: 28px;
          border: none;
          background: #f1f5f9;
          border-radius: 50%;
          cursor: pointer;
          font-size: 18px;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .dismiss-btn:hover {
          background: #e2e8f0;
        }

        .score-overview {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 20px;
          padding-bottom: 16px;
          border-bottom: 1px solid #e2e8f0;
        }

        .overall-score {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 16px 24px;
          border: 3px solid;
          border-radius: 12px;
          min-width: 80px;
        }

        .score-value {
          font-size: 32px;
          font-weight: 700;
          line-height: 1;
        }

        .score-label {
          font-size: 12px;
          color: #64748b;
          margin-top: 4px;
        }

        .score-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .badge {
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 500;
        }

        .badge-success {
          background: #dcfce7;
          color: #166534;
        }

        .dimension-scores {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .dimension-row {
          display: grid;
          grid-template-columns: 1fr 2fr auto;
          gap: 12px;
          align-items: center;
        }

        .dimension-info {
          display: flex;
          flex-direction: column;
        }

        .dimension-label {
          font-size: 14px;
          font-weight: 500;
          color: #1e293b;
        }

        .dimension-weight {
          font-size: 11px;
          color: #94a3b8;
        }

        .dimension-score-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .score-bar-container {
          flex: 1;
          height: 8px;
          background: #e2e8f0;
          border-radius: 4px;
          overflow: hidden;
        }

        .score-bar {
          height: 100%;
          border-radius: 4px;
          transition: width 0.5s ease-out;
        }

        .score-number {
          font-size: 14px;
          font-weight: 600;
          min-width: 40px;
        }

        .score-status {
          font-size: 12px;
          min-width: 80px;
          text-align: right;
        }

        .details-toggle {
          width: 100%;
          margin-top: 16px;
          padding: 8px;
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          color: #64748b;
        }

        .details-toggle:hover {
          background: #f1f5f9;
        }

        .score-details {
          margin-top: 16px;
          padding: 16px;
          background: #f8fafc;
          border-radius: 12px;
        }

        .score-details h4 {
          margin: 0 0 12px 0;
          font-size: 14px;
          font-weight: 600;
          color: #1e293b;
        }

        .score-details ul {
          margin: 0;
          padding-left: 20px;
        }

        .score-details li {
          margin-bottom: 8px;
          font-size: 13px;
          color: #475569;
        }

        .score-details li:last-child {
          margin-bottom: 0;
        }
      `}</style>
    </div>
  )
}
