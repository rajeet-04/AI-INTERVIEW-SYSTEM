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