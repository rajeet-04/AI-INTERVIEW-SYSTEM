import { useState, useEffect } from "react"
import axios from "axios"
import ChatBubble from "../components/ChatBubble"
import VoiceButton from "../components/VoiceButton"
import VoiceConsent from "../components/VoiceConsent"
import VoiceTranscript from "../components/VoiceTranscript"
import useVoiceStream from "../hooks/useVoiceStream"

/**
 * Mock Interview Page
 * 
 * Supports both text-based and voice-based interviews.
 * Voice mode uses Deepgram Nova-3 for real-time STT.
 */
export default function MockInterview() {
  const [text, setText] = useState("")
  const [chat, setChat] = useState([])
  const [mode, setMode] = useState("text") // "text" or "voice"
  const [showConsent, setShowConsent] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [voiceActive, setVoiceActive] = useState(false)
  const [interimText, setInterimText] = useState("")
  const [transcripts, setTranscripts] = useState([])
  const [voiceError, setVoiceError] = useState(null)

  // Voice stream handler
  const handleTranscript = (result) => {
    if (result.isFinal) {
      // Add to transcripts as final
      setTranscripts(prev => [...prev, {
        text: result.text,
        isFinal: true,
        confidence: result.confidence,
        timestamp: Date.now()
      }])
      
      // Auto-submit final transcript as answer
      if (result.text.trim().length > 0) {
        submitVoiceAnswer(result.text)
      }
      
      // Clear interim
      setInterimText("")
    } else {
      // Show interim
      setInterimText(result.text)
    }
  }

  const handleVoiceError = (error) => {
    console.error("Voice error:", error)
    setVoiceError(error)
    setVoiceActive(false)
  }

  const handleVoiceStatus = (status) => {
    console.log("Voice status:", status)
    if (status === "streaming") {
      setVoiceActive(true)
    } else if (status === "stopped" || status === "disconnected") {
      setVoiceActive(false)
    }
  }

  // Voice stream hook
  const { isStreaming, isConnected, latency, startStreaming, stopStreaming } = useVoiceStream({
    sessionId,
    onTranscript: handleTranscript,
    onError: handleVoiceError,
    onStatusChange: handleVoiceStatus
  })

  // Text mode send
  const send = async () => {
    if (!text.trim()) return

    const res = await axios.post("http://127.0.0.1:8000/evaluate", { answer: text })

    setChat([
      ...chat,
      { msg: text, type: "user" },
      { msg: res.data.result, type: "ai" }
    ])

    setText("")
  }

  // Voice mode - submit answer
  const submitVoiceAnswer = async (answerText) => {
    const res = await axios.post("http://127.0.0.1:8000/evaluate", { answer: answerText })

    setChat(prev => [
      ...prev,
      { msg: answerText, type: "user" },
      { msg: res.data.result, type: "ai" }
    ])
  }

  // Start voice interview
  const startVoiceInterview = async () => {
    try {
      // Create voice session
      const res = await axios.post("http://127.0.0.1:8000/voice/connect", {
        user_id: "anonymous"
      })
      
      setSessionId(res.data.session_id)
      setMode("voice")
      setShowConsent(false)
      setVoiceError(null)
      
      // Start streaming after short delay to ensure session is ready
      setTimeout(() => {
        startStreaming()
      }, 500)
    } catch (err) {
      console.error("Failed to start voice session:", err)
      setVoiceError("Failed to connect to voice service")
    }
  }

  // Enable voice mode
  const enableVoice = () => {
    setShowConsent(true)
  }

  // Handle consent given
  const handleConsentGiven = () => {
    setShowConsent(false)
    startVoiceInterview()
  }

  // Handle consent cancelled
  const handleConsentCancelled = () => {
    setShowConsent(false)
  }

  // Stop voice mode
  const stopVoice = () => {
    stopStreaming()
    setVoiceActive(false)
    setMode("text")
    setSessionId(null)
    setTranscripts([])
    setInterimText("")
  }

  // Toggle voice mode
  const toggleVoice = () => {
    if (mode === "voice") {
      stopVoice()
    } else {
      enableVoice()
    }
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isStreaming) {
        stopStreaming()
      }
    }
  }, [])

  return (
    <div className="container mock-interview">
      <div className="interview-header">
        <h2>Mock Interview</h2>
        <div className="mode-toggle">
          <button
            className={`mode-btn ${mode === "text" ? "active" : ""}`}
            onClick={() => mode !== "text" && setMode("text")}
          >
            💬 Text
          </button>
          <button
            className={`mode-btn ${mode === "voice" ? "active" : ""}`}
            onClick={() => mode !== "voice" && enableVoice()}
          >
            🎤 Voice
          </button>
        </div>
      </div>

      {/* Voice mode indicator and controls */}
      {mode === "voice" && (
        <div className="voice-controls">
          <div className="voice-status">
            <span className={`status-dot ${isConnected ? "connected" : ""}`}></span>
            <span>{isConnected ? "Connected" : "Connecting..."}</span>
            {isStreaming && latency > 0 && (
              <span className="latency-badge">Latency: {latency}ms</span>
            )}
          </div>
          <button className="btn btn-danger" onClick={stopVoice}>
            Stop Voice
          </button>
        </div>
      )}

      {/* Voice transcript */}
      {mode === "voice" && (
        <VoiceTranscript
          transcripts={transcripts}
          interimText={interimText}
          isActive={isStreaming}
        />
      )}

      {/* Voice error */}
      {voiceError && (
        <div className="error-banner">
          ⚠️ {voiceError}
        </div>
      )}

      {/* Chat area */}
      <div className="chat-area">
        {chat.map((c, i) => (
          <ChatBubble key={i} msg={c.msg} type={c.type} />
        ))}
      </div>

      {/* Input area */}
      <div className="input-area">
        {mode === "text" ? (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && send()}
              placeholder="Type your answer..."
            />
            <button className="btn" onClick={send}>Send</button>
            <button className="btn secondary" onClick={toggleVoice}>
              🎤 Switch to Voice
            </button>
          </div>
        ) : (
          <div className="voice-input-area">
            <div className="voice-hint">
              {isStreaming ? (
                <>
                  <span className="pulse-dot"></span>
                  Listening... Speak now
                </>
              ) : (
                "Click 'Start Voice' to begin recording"
              )}
            </div>
            {!isStreaming ? (
              <button
                className="btn btn-primary btn-large"
                onClick={() => startStreaming()}
                disabled={!isConnected}
              >
                🎤 Start Voice
              </button>
            ) : (
              <button className="btn btn-secondary" onClick={stopVoice}>
                ⏹️ Stop
              </button>
            )}
          </div>
        )}
      </div>

      {/* Consent dialog */}
      {showConsent && (
        <VoiceConsent
          onConsent={handleConsentGiven}
          onCancel={handleConsentCancelled}
        />
      )}

      <style>{`
        .interview-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .interview-header h2 {
          margin: 0;
        }

        .mode-toggle {
          display: flex;
          background: #f1f5f9;
          border-radius: 8px;
          padding: 4px;
        }

        .mode-btn {
          padding: 8px 16px;
          border: none;
          background: transparent;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          transition: all 0.2s ease;
        }

        .mode-btn:hover {
          background: #e2e8f0;
        }

        .mode-btn.active {
          background: white;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .voice-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          margin-bottom: 16px;
        }

        .voice-status {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          color: #64748b;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #94a3b8;
        }

        .status-dot.connected {
          background: #22c55e;
        }

        .latency-badge {
          background: #dcfce7;
          color: #166534;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
        }

        .btn-danger {
          background: #dc2626;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
        }

        .btn-danger:hover {
          background: #b91c1c;
        }

        .error-banner {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 16px;
        }

        .chat-area {
          min-height: 300px;
          max-height: 400px;
          overflow-y: auto;
          padding: 16px;
          background: #fafafa;
          border-radius: 12px;
          margin-bottom: 16px;
        }

        .input-area {
          margin-top: 12px;
        }

        .voice-input-area {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 24px;
          background: #f8fafc;
          border-radius: 12px;
        }

        .voice-hint {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #64748b;
          font-size: 14px;
        }

        .pulse-dot {
          width: 10px;
          height: 10px;
          background: #4f46e5;
          border-radius: 50%;
          animation: pulse 1s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.7; }
        }

        .btn-large {
          padding: 16px 32px;
          font-size: 16px;
        }

        .input {
          flex: 1;
        }

        .btn.secondary {
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          color: #475569;
        }

        .btn.secondary:hover {
          background: #e2e8f0;
        }
      `}</style>
    </div>
  )
}
