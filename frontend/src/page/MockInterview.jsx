import { useState, useEffect, useCallback } from "react"
import axios from "axios"
import ChatBubble from "../components/ChatBubble"
import VoiceButton from "../components/VoiceButton"
import VoiceConsent from "../components/VoiceConsent"
import VoiceTranscript from "../components/VoiceTranscript"
import ScoreDisplay from "../components/ScoreDisplay"
import useVoiceStream from "../hooks/useVoiceStream"
import useAudioPlayback from "../hooks/useAudioPlayback"

/**
 * Mock Interview Page
 * 
 * Supports both text-based and voice-based interviews with AI conversation.
 * Voice mode includes real-time STT, TTS responses, and per-question scoring.
 */
export default function MockInterview() {
  const [text, setText] = useState("")
  const [chat, setChat] = useState([])
  const [mode, setMode] = useState("text") // "text" or "voice"
  const [showConsent, setShowConsent] = useState(false)
  
  // Voice AI conversation state
  const [conversationSessionId, setConversationSessionId] = useState(null)
  const [voiceStreamSessionId, setVoiceStreamSessionId] = useState(null)
  const [isAIspeaking, setIsAIspeaking] = useState(false)
  const [currentScore, setCurrentScore] = useState(null)
  const [performance, setPerformance] = useState(null)
  const [isInterviewComplete, setIsInterviewComplete] = useState(false)
  
  // Legacy voice streaming state (for basic voice)
  const [legacyVoiceSessionId, setLegacyVoiceSessionId] = useState(null)
  const [voiceActive, setVoiceActive] = useState(false)
  const [interimText, setInterimText] = useState("")
  const [transcripts, setTranscripts] = useState([])
  const [voiceError, setVoiceError] = useState(null)

  // Audio playback for TTS
  const { isPlaying, speak, stop: stopAudio, interrupt: interruptAudio } = useAudioPlayback({
    onPlaybackStart: () => setIsAIspeaking(true),
    onPlaybackEnd: () => setIsAIspeaking(false)
  })

  // Voice stream handler for legacy mode
  const handleTranscript = useCallback((result) => {
    if (result.isFinal) {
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
      
      setInterimText("")
    } else {
      setInterimText(result.text)
    }
  }, [])

  const handleVoiceError = useCallback((error) => {
    console.error("Voice error:", error)
    setVoiceError(error)
    setVoiceActive(false)
  }, [])

  const handleVoiceStatus = useCallback((status) => {
    console.log("Voice status:", status)
    if (status === "streaming") {
      setVoiceActive(true)
    } else if (status === "stopped" || status === "disconnected") {
      setVoiceActive(false)
    }
  }, [])

  // Voice stream hook
  const { isStreaming, isConnected, latency, startStreaming, stopStreaming } = useVoiceStream({
    sessionId: voiceStreamSessionId,
    onTranscript: handleTranscript,
    onError: handleVoiceError,
    onStatusChange: handleVoiceStatus
  })

  // Start voice AI interview
  const startVoiceAIInterview = async () => {
    try {
      setShowConsent(false)
      setVoiceError(null)
      
      // Start voice interview via conversation manager
      const res = await axios.post("http://127.0.0.1:8000/voice-interview/start", {
        role: "Software Engineer"
      })
      
      setConversationSessionId(res.data.session_id)
      setMode("voice")
      
      // Show introduction and first question
      const intro = res.data.introduction
      const firstQuestion = res.data.first_question
      
      // Add to chat
      setChat([
        { msg: intro, type: "ai" },
        { msg: firstQuestion, type: "ai-question" }
      ])
      
      // Speak the introduction and question
      await speak(intro + " " + firstQuestion)
      
    } catch (err) {
      console.error("Failed to start voice interview:", err)
      setVoiceError("Failed to start voice interview. Using basic voice mode.")
      // Fall back to basic voice mode
      startBasicVoiceInterview()
    }
  }

  // Fallback to basic voice interview (no AI conversation)
  const startBasicVoiceInterview = async () => {
    try {
      const res = await axios.post("http://127.0.0.1:8000/voice/connect", {
        user_id: "anonymous"
      })
      
      setLegacyVoiceSessionId(res.data.session_id)
      setVoiceStreamSessionId(res.data.session_id)
      setMode("voice")
      
      setTimeout(() => {
        startStreaming()
      }, 500)
    } catch (err) {
      console.error("Failed to start basic voice session:", err)
      setVoiceError("Failed to connect to voice service")
    }
  }

  // Submit voice answer for AI interview
  const submitVoiceAnswer = async (answerText) => {
    if (!conversationSessionId) return

    try {
      // Stop any current audio
      stopAudio()
      setIsAIspeaking(false)
      
      // Submit answer for evaluation
      const res = await axios.post("http://127.0.0.1:8000/voice-interview/answer", {
        session_id: conversationSessionId,
        transcript: answerText,
        answer_text: answerText
      })
      
      const { score, next_question, performance: perf } = res.data
      
      // Show score
      setCurrentScore(score)
      setPerformance(perf)
      
      // Add to chat
      setChat(prev => [
        ...prev,
        { msg: answerText, type: "user" },
        { msg: next_question, type: "ai-question" }
      ])
      
      // Speak the AI response
      await speak(next_question)
      
    } catch (err) {
      console.error("Failed to submit answer:", err)
      // Fallback to basic evaluation
      const res = await axios.post("http://127.0.0.1:8000/evaluate", { answer: answerText })
      setChat(prev => [
        ...prev,
        { msg: answerText, type: "user" },
        { msg: res.data.result, type: "ai" }
      ])
    }
  }

  // Complete voice interview
  const completeInterview = async () => {
    if (!conversationSessionId) return

    try {
      const res = await axios.post("http://127.0.0.1:8000/voice-interview/complete", {
        session_id: conversationSessionId
      })
      
      const { wrap_up, summary } = res.data
      
      setChat(prev => [...prev, { msg: wrap_up, type: "ai" }])
      setPerformance(summary.performance)
      setIsInterviewComplete(true)
      
      await speak(wrap_up)
      
    } catch (err) {
      console.error("Failed to complete interview:", err)
    }
  }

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

  // Handle consent given
  const handleConsentGiven = () => {
    setShowConsent(false)
    startVoiceAIInterview()
  }

  // Handle consent cancelled
  const handleConsentCancelled = () => {
    setShowConsent(false)
  }

  // Stop voice mode
  const stopVoice = () => {
    stopAudio()
    stopStreaming()
    setVoiceActive(false)
    setMode("text")
    setConversationSessionId(null)
    setVoiceStreamSessionId(null)
    setLegacyVoiceSessionId(null)
    setTranscripts([])
    setInterimText("")
    setCurrentScore(null)
    setPerformance(null)
    setIsInterviewComplete(false)
  }

  // Toggle voice mode
  const toggleVoice = () => {
    if (mode === "voice") {
      stopVoice()
    } else {
      setShowConsent(true)
    }
  }

  // Interrupt AI when user starts speaking
  const handleUserStartSpeaking = () => {
    if (isAIspeaking || isPlaying) {
      interruptAudio()
      setIsAIspeaking(false)
    }
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isStreaming) {
        stopStreaming()
      }
      stopAudio()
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
            onClick={() => mode !== "voice" && setShowConsent(true)}
          >
            🎤 Voice
          </button>
        </div>
      </div>

      {/* Voice mode indicator */}
      {mode === "voice" && (
        <div className="voice-controls">
          <div className="voice-status">
            <span className={`status-dot ${conversationSessionId ? "connected" : (isConnected ? "connected" : "")}`}></span>
            <span>
              {isAIspeaking ? "AI Speaking..." : 
               conversationSessionId ? "AI Interview Active" :
               isConnected ? "Connected" : "Connecting..."}
            </span>
            {performance && (
              <span className="perf-badge">
                Q{performance.total_answers + 1}
              </span>
            )}
          </div>
          <div className="voice-actions">
            {conversationSessionId && !isInterviewComplete && (
              <button className="btn btn-secondary btn-small" onClick={completeInterview}>
                Complete Interview
              </button>
            )}
            <button className="btn btn-danger btn-small" onClick={stopVoice}>
              End Session
            </button>
          </div>
        </div>
      )}

      {/* Score display */}
      {currentScore && (
        <div className="score-section">
          <ScoreDisplay 
            score={currentScore} 
            onDismiss={() => setCurrentScore(null)} 
          />
        </div>
      )}

      {/* Voice transcript (basic mode) */}
      {mode === "voice" && legacyVoiceSessionId && !conversationSessionId && (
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
        {isAIspeaking && (
          <div className="ai-speaking-indicator">
            <span className="speaking-dot"></span>
            AI is speaking...
          </div>
        )}
      </div>

      {/* Performance summary */}
      {performance && isInterviewComplete && (
        <div className="performance-summary">
          <h3>Interview Complete!</h3>
          <div className="perf-grid">
            <div className="perf-item">
              <span className="perf-label">Content</span>
              <span className="perf-value">{performance.content_avg.toFixed(1)}</span>
            </div>
            <div className="perf-item">
              <span className="perf-label">Communication</span>
              <span className="perf-value">{performance.communication_avg.toFixed(1)}</span>
            </div>
            <div className="perf-item">
              <span className="perf-label">Technical</span>
              <span className="perf-value">{performance.technical_avg.toFixed(1)}</span>
            </div>
            <div className="perf-item">
              <span className="perf-label">Confidence</span>
              <span className="perf-value">{performance.confidence_avg.toFixed(1)}</span>
            </div>
          </div>
          {performance.strong_areas?.length > 0 && (
            <p className="perf-highlight success">Strong: {performance.strong_areas.join(", ")}</p>
          )}
          {performance.weak_areas?.length > 0 && (
            <p className="perf-highlight warning">Areas to improve: {performance.weak_areas.join(", ")}</p>
          )}
        </div>
      )}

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
              🎤 Voice
            </button>
          </div>
        ) : conversationSessionId ? (
          <div className="voice-input-area">
            <div className="voice-hint">
              {isAIspeaking ? (
                "AI is responding..."
              ) : isInterviewComplete ? (
                "Interview complete! Review your performance above."
              ) : (
                <>
                  <span className="pulse-dot"></span>
                  Listening for your response...
                </>
              )}
            </div>
            <div className="voice-buttons">
              {!isInterviewComplete && (
                <button className="btn btn-primary" onClick={completeInterview}>
                  Finish Interview
                </button>
              )}
            </div>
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

        .perf-badge {
          background: #ede9fe;
          color: #6d28d9;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 500;
        }

        .voice-actions {
          display: flex;
          gap: 8px;
        }

        .btn-small {
          padding: 6px 12px;
          font-size: 12px;
        }

        .score-section {
          margin-bottom: 16px;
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

        .ai-speaking-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: #ede9fe;
          border-radius: 8px;
          color: #6d28d9;
          font-size: 14px;
        }

        .speaking-dot {
          width: 8px;
          height: 8px;
          background: #6d28d9;
          border-radius: 50%;
          animation: pulse 1s ease-in-out infinite;
        }

        .performance-summary {
          background: white;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 16px;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }

        .performance-summary h3 {
          margin: 0 0 16px 0;
          color: #1e293b;
        }

        .perf-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 16px;
        }

        .perf-item {
          text-align: center;
          padding: 12px;
          background: #f8fafc;
          border-radius: 8px;
        }

        .perf-label {
          display: block;
          font-size: 12px;
          color: #64748b;
          margin-bottom: 4px;
        }

        .perf-value {
          font-size: 24px;
          font-weight: 700;
          color: #1e293b;
        }

        .perf-highlight {
          margin: 8px 0;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 14px;
        }

        .perf-highlight.success {
          background: #dcfce7;
          color: #166534;
        }

        .perf-highlight.warning {
          background: #fef9c3;
          color: #854d0e;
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

        .voice-buttons {
          display: flex;
          gap: 12px;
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
