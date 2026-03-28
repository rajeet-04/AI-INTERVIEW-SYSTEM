import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import ChatBubble from "../components/ChatBubble";
import VoiceButton from "../components/VoiceButton";
import VoiceConsent from "../components/VoiceConsent";
import VoiceTranscript from "../components/VoiceTranscript";
import ScoreDisplay from "../components/ScoreDisplay";
import useVoiceStream from "../hooks/useVoiceStream";
import useAudioPlayback from "../hooks/useAudioPlayback";
import { Mic, Send, Loader2, Volume2, StopCircle } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function MockInterview() {
  const [text, setText] = useState("");
  const [chat, setChat] = useState([]);
  const [mode, setMode] = useState("text");
  const [showConsent, setShowConsent] = useState(false);
  const [loading, setLoading] = useState(false);

  const [conversationSessionId, setConversationSessionId] = useState(null);
  const [voiceStreamSessionId, setVoiceStreamSessionId] = useState(null);
  const [isAIspeaking, setIsAIspeaking] = useState(false);
  const [currentScore, setCurrentScore] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [isInterviewComplete, setIsInterviewComplete] = useState(false);

  const [legacyVoiceSessionId, setLegacyVoiceSessionId] = useState(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [transcripts, setTranscripts] = useState([]);
  const [voiceError, setVoiceError] = useState(null);

  const { isPlaying, speak, stop: stopAudio, interrupt: interruptAudio } = useAudioPlayback({
    onPlaybackStart: () => setIsAIspeaking(true),
    onPlaybackEnd: () => setIsAIspeaking(false),
  });

  const handleTranscript = useCallback((result) => {
    if (result.isFinal) {
      setTranscripts((prev) => [
        ...prev,
        {
          text: result.text,
          isFinal: true,
          confidence: result.confidence,
          timestamp: Date.now(),
        },
      ]);

      if (result.text.trim().length > 0) {
        submitVoiceAnswer(result.text);
      }

      setInterimText("");
    } else {
      setInterimText(result.text);
    }
  }, []);

  const handleVoiceError = useCallback((error) => {
    console.error("Voice error:", error);
    setVoiceError(error);
    setVoiceActive(false);
  }, []);

  const handleVoiceStatus = useCallback((status) => {
    console.log("Voice status:", status);
    if (status === "streaming") {
      setVoiceActive(true);
    } else if (status === "stopped" || status === "disconnected") {
      setVoiceActive(false);
    }
  }, []);

  const { isStreaming, isConnected, latency, startStreaming, stopStreaming } = useVoiceStream({
    sessionId: voiceStreamSessionId,
    onTranscript: handleTranscript,
    onError: handleVoiceError,
    onStatusChange: handleVoiceStatus,
  });

  const startVoiceAIInterview = async () => {
    try {
      setShowConsent(false);
      setVoiceError(null);

      const res = await axios.post(`${API_URL}/voice-interview/start`, {
        role: "Software Engineer",
      });

      setConversationSessionId(res.data.session_id);
      setMode("voice");

      const intro = res.data.introduction;
      const firstQuestion = res.data.first_question;

      setChat([
        { msg: intro, type: "ai" },
        { msg: firstQuestion, type: "ai-question" },
      ]);

      await speak(intro + " " + firstQuestion);
    } catch (err) {
      console.error("Failed to start voice interview:", err);
      setVoiceError("Failed to start voice interview. Using basic voice mode.");
      startBasicVoiceInterview();
    }
  };

  const startBasicVoiceInterview = async () => {
    try {
      const res = await axios.post(`${API_URL}/voice/connect`, {
        user_id: "anonymous",
      });

      setLegacyVoiceSessionId(res.data.session_id);
      setVoiceStreamSessionId(res.data.session_id);
      setMode("voice");

      setTimeout(() => {
        startStreaming();
      }, 500);
    } catch (err) {
      console.error("Failed to start basic voice session:", err);
      setVoiceError("Failed to connect to voice service");
    }
  };

  const submitVoiceAnswer = async (answerText) => {
    if (!conversationSessionId) return;

    try {
      stopAudio();
      setIsAIspeaking(false);

      const res = await axios.post(`${API_URL}/voice-interview/answer`, {
        session_id: conversationSessionId,
        transcript: answerText,
        answer_text: answerText,
      });

      const { score, next_question, performance: perf } = res.data;

      setCurrentScore(score);
      setPerformance(perf);

      setChat((prev) => [
        ...prev,
        { msg: answerText, type: "user" },
        { msg: next_question, type: "ai-question" },
      ]);

      await speak(next_question);
    } catch (err) {
      console.error("Failed to submit answer:", err);
      const res = await axios.post(`${API_URL}/evaluate`, { answer: answerText });
      setChat((prev) => [
        ...prev,
        { msg: answerText, type: "user" },
        { msg: res.data.result, type: "ai" },
      ]);
    }
  };

  const completeInterview = async () => {
    if (!conversationSessionId) return;

    try {
      const res = await axios.post(`${API_URL}/voice-interview/complete`, {
        session_id: conversationSessionId,
      });

      const { wrap_up, summary } = res.data;

      setChat((prev) => [...prev, { msg: wrap_up, type: "ai" }]);
      setPerformance(summary.performance);
      setIsInterviewComplete(true);

      await speak(wrap_up);
    } catch (err) {
      console.error("Failed to complete interview:", err);
    }
  };

  const send = async () => {
    if (!text.trim() || loading) return;

    try {
      setLoading(true);
      const res = await axios.post(`${API_URL}/evaluate`, { answer: text });

      setChat((prev) => [
        ...prev,
        { msg: text, type: "user" },
        { msg: res.data.result, type: "ai" },
      ]);

      setText("");
    } catch (err) {
      console.error("Failed to send:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleConsentGiven = () => {
    setShowConsent(false);
    startVoiceAIInterview();
  };

  const handleConsentCancelled = () => {
    setShowConsent(false);
  };

  const stopVoice = () => {
    stopAudio();
    stopStreaming();
    setVoiceActive(false);
    setMode("text");
    setConversationSessionId(null);
    setVoiceStreamSessionId(null);
    setLegacyVoiceSessionId(null);
    setTranscripts([]);
    setInterimText("");
    setCurrentScore(null);
    setPerformance(null);
    setIsInterviewComplete(false);
  };

  const toggleVoice = () => {
    if (mode === "voice") {
      stopVoice();
    } else {
      setShowConsent(true);
    }
  };

  useEffect(() => {
    return () => {
      if (isStreaming) {
        stopStreaming();
      }
      stopAudio();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="heading-2 mb-1">Mock Interview</h1>
            <p className="text-muted text-sm">Practice with AI-powered interviews</p>
          </div>

          <div className="flex items-center gap-2 bg-[var(--color-surface)] rounded-lg p-1">
            <button
              onClick={() => mode !== "text" && setMode("text")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                mode === "text" ? "bg-[var(--color-primary)] text-white" : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              }`}
            >
              Text
            </button>
            <button
              onClick={() => mode !== "voice" && setShowConsent(true)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                mode === "voice" ? "bg-[var(--color-primary)] text-white" : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              }`}
            >
              Voice
            </button>
          </div>
        </div>

        {mode === "voice" && (
          <div className="card mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${conversationSessionId || isConnected ? "bg-green-500" : "bg-gray-400"}`} />
                <span className="text-sm text-[var(--color-text-muted)]">
                  {isAIspeaking
                    ? "AI Speaking..."
                    : conversationSessionId
                    ? "AI Interview Active"
                    : isConnected
                    ? "Connected"
                    : "Connecting..."}
                </span>
                {performance && (
                  <span className="badge-primary">Q{performance.total_answers + 1}</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {conversationSessionId && !isInterviewComplete && (
                  <button onClick={completeInterview} className="btn-secondary btn-sm">
                    Complete Interview
                  </button>
                )}
                <button onClick={stopVoice} className="btn-danger btn-sm flex items-center gap-1">
                  <StopCircle className="w-4 h-4" />
                  End Session
                </button>
              </div>
            </div>
          </div>
        )}

        {currentScore && (
          <div className="mb-4">
            <ScoreDisplay score={currentScore} onDismiss={() => setCurrentScore(null)} />
          </div>
        )}

        {mode === "voice" && legacyVoiceSessionId && !conversationSessionId && (
          <VoiceTranscript transcripts={transcripts} interimText={interimText} isActive={isStreaming} />
        )}

        {voiceError && (
          <div className="mb-4 p-3 rounded-lg bg-[var(--color-danger)]/10 border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-sm">
            {voiceError}
          </div>
        )}

        <div className="card mb-4">
          <div className="min-h-[400px] max-h-[500px] overflow-y-auto space-y-4">
            {chat.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-[var(--color-text-muted)]">
                <Mic className="w-12 h-12 mb-4 opacity-50" />
                <p>Start your mock interview</p>
                <p className="text-sm mt-1">Type your answer or switch to voice mode</p>
              </div>
            ) : (
              chat.map((c, i) => (
                <ChatBubble key={i} msg={c.msg} type={c.type} />
              ))
            )}

            {isAIspeaking && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-sm">
                <Volume2 className="w-4 h-4 animate-pulse" />
                AI is speaking...
              </div>
            )}
          </div>
        </div>

        {performance && isInterviewComplete && (
          <div className="card mb-4">
            <h3 className="heading-3 mb-4">Interview Complete!</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              {Object.entries(performance).filter(([key]) => key.endsWith("_avg")).map(([key, value]) => (
                <div key={key} className="text-center p-4 bg-[var(--color-surface)] rounded-lg">
                  <div className="text-2xl font-bold">{typeof value === "number" ? value.toFixed(1) : value}</div>
                  <div className="text-sm text-[var(--color-text-muted)] capitalize">
                    {key.replace("_avg", "").replace("_", " ")}
                  </div>
                </div>
              ))}
            </div>
            {performance.strong_areas?.length > 0 && (
              <p className="text-sm text-[var(--color-accent)]">Strong: {performance.strong_areas.join(", ")}</p>
            )}
            {performance.weak_areas?.length > 0 && (
              <p className="text-sm text-[var(--color-warning)]">Areas to improve: {performance.weak_areas.join(", ")}</p>
            )}
          </div>
        )}

        <div className="card">
          {mode === "text" ? (
            <div className="flex gap-3">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && send()}
                placeholder="Type your answer..."
                className="input flex-1"
              />
              <button
                onClick={send}
                disabled={loading || !text.trim()}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send
              </button>
              <button onClick={toggleVoice} className="btn-secondary flex items-center gap-2">
                <Mic className="w-4 h-4" />
                Voice
              </button>
            </div>
          ) : conversationSessionId ? (
            <div className="text-center py-6">
              <div className="text-[var(--color-text-muted)] mb-4">
                {isAIspeaking
                  ? "AI is responding..."
                  : isInterviewComplete
                  ? "Interview complete! Review your performance above."
                  : "Listening for your response..."}
              </div>
              {!isInterviewComplete && (
                <button onClick={completeInterview} className="btn-primary">
                  Finish Interview
                </button>
              )}
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="text-[var(--color-text-muted)] mb-4">
                {isStreaming ? "Listening... Speak now" : "Click 'Start Voice' to begin recording"}
              </div>
              {!isStreaming ? (
                <button
                  onClick={() => startStreaming()}
                  disabled={!isConnected}
                  className="btn-primary flex items-center gap-2 mx-auto"
                >
                  <Mic className="w-5 h-5" />
                  Start Voice
                </button>
              ) : (
                <button onClick={stopVoice} className="btn-secondary flex items-center gap-2">
                  <StopCircle className="w-4 h-4" />
                  Stop
                </button>
              )}
            </div>
          )}
        </div>

        {showConsent && <VoiceConsent onConsent={handleConsentGiven} onCancel={handleConsentCancelled} />}
      </div>
    </div>
  );
}
