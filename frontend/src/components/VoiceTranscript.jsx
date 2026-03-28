import { useRef, useEffect } from "react"

/**
 * Voice Transcript Display
 * 
 * Shows real-time transcription during voice interview.
 * Displays interim results differently from finalized text.
 * 
 * Features:
 * - Live transcription display
 * - Interim results shown with different styling
 * - Finalized text styling
 * - Smooth scroll to latest
 */
export default function VoiceTranscript({ 
  transcripts = [], 
  isActive = false,
  interimText = "" 
}) {
  const containerRef = useRef(null)
  const lastTranscriptRef = useRef(null)

  // Auto-scroll to bottom when new transcripts arrive
  useEffect(() => {
    if (containerRef.current && transcripts.length > 0) {
      const latest = transcripts[transcripts.length - 1]
      if (lastTranscriptRef.current !== latest.text) {
        lastTranscriptRef.current = latest.text
        containerRef.current.scrollTop = containerRef.current.scrollHeight
      }
    }
  }, [transcripts, interimText])

  // Auto-scroll during active streaming
  useEffect(() => {
    if (isActive && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [interimText, isActive])

  return (
    <div className="voice-transcript-container">
      <div className="transcript-header">
        <span className="transcript-icon">📝</span>
        <span>Live Transcript</span>
        {isActive && (
          <span className="recording-indicator">
            <span className="recording-dot"></span>
            Recording
          </span>
        )}
      </div>

      <div className="transcript-content" ref={containerRef}>
        {transcripts.length === 0 && !interimText && (
          <div className="transcript-placeholder">
            Start speaking to see your words appear here...
          </div>
        )}

        {transcripts.map((t, i) => (
          <div 
            key={i} 
            className={`transcript-segment ${t.isFinal ? 'final' : 'interim'}`}
          >
            {t.text}
          </div>
        ))}

        {interimText && (
          <div className="transcript-segment interim interim-active">
            {interimText}
            <span className="interim-cursor">|</span>
          </div>
        )}
      </div>

      <style>{`
        .voice-transcript-container {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          overflow: hidden;
        }

        .transcript-header {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: #f1f5f9;
          border-bottom: 1px solid #e2e8f0;
          font-size: 14px;
          font-weight: 500;
          color: #475569;
        }

        .transcript-icon {
          font-size: 16px;
        }

        .recording-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-left: auto;
          color: #dc2626;
          font-size: 12px;
        }

        .recording-dot {
          width: 8px;
          height: 8px;
          background: #dc2626;
          border-radius: 50%;
          animation: pulse 1s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .transcript-content {
          height: 200px;
          overflow-y: auto;
          padding: 16px;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        .transcript-placeholder {
          color: #94a3b8;
          font-style: italic;
          text-align: center;
          padding: 40px 20px;
        }

        .transcript-segment {
          margin-bottom: 8px;
          line-height: 1.6;
          color: #334155;
        }

        .transcript-segment.final {
          color: #1e293b;
          font-weight: 400;
        }

        .transcript-segment.interim {
          color: #64748b;
          font-style: italic;
        }

        .transcript-segment.interim-active {
          color: #475569;
          font-style: normal;
        }

        .interim-cursor {
          animation: blink 0.8s ease-in-out infinite;
          color: #4f46e5;
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }

        /* Scrollbar styling */
        .transcript-content::-webkit-scrollbar {
          width: 6px;
        }

        .transcript-content::-webkit-scrollbar-track {
          background: #f1f5f9;
        }

        .transcript-content::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }

        .transcript-content::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  )
}
