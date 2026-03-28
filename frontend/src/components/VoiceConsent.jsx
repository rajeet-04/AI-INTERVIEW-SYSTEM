import { useState } from "react"

/**
 * Voice Consent Dialog
 * 
 * Displays a clear consent dialog before voice recording begins.
 * User must explicitly consent before any audio is captured.
 * 
 * Features:
 * - Clear explanation of voice recording
 * - Microphone permission notice
 * - Start/Cancel buttons
 * - Session-scoped consent (remembered during interview)
 */
export default function VoiceConsent({ onConsent, onCancel, role = "interview" }) {
  const [rememberChoice, setRememberChoice] = useState(false)

  const handleConsent = () => {
    // If remember choice, store in sessionStorage
    if (rememberChoice) {
      sessionStorage.setItem("voice_consent_given", "true")
    }
    onConsent()
  }

  // Check if already consented in this session
  const alreadyConsented = sessionStorage.getItem("voice_consent_given") === "true"

  if (alreadyConsented) {
    // Skip dialog if already consented in session
    return null
  }

  return (
    <div className="voice-consent-overlay">
      <div className="voice-consent-dialog">
        <div className="consent-header">
          <span className="consent-icon">🎤</span>
          <h3>Enable Voice Interview</h3>
        </div>

        <div className="consent-content">
          <p className="consent-description">
            Voice interviews allow you to speak naturally rather than typing your answers.
            Your responses will be transcribed in real-time.
          </p>

          <div className="consent-notice">
            <h4>What this means:</h4>
            <ul>
              <li>
                <strong>🎙️ Microphone access required</strong>
                <p>We'll need to access your microphone to capture your voice.</p>
              </li>
              <li>
                <strong>🔊 Real-time transcription</strong>
                <p>Your speech will be converted to text as you speak.</p>
              </li>
              <li>
                <strong>🔒 Privacy protected</strong>
                <p>Audio is processed securely and never stored after the session.</p>
              </li>
            </ul>
          </div>

          <div className="consent-checkbox">
            <label>
              <input
                type="checkbox"
                checked={rememberChoice}
                onChange={(e) => setRememberChoice(e.target.checked)}
              />
              <span>Remember this choice for this session</span>
            </label>
          </div>
        </div>

        <div className="consent-actions">
          <button 
            className="btn btn-secondary" 
            onClick={onCancel}
          >
            Continue with Text
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleConsent}
            autoFocus
          >
            Enable Voice
          </button>
        </div>

        <style>{`
          .voice-consent-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.6);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            backdrop-filter: blur(4px);
          }

          .voice-consent-dialog {
            background: white;
            border-radius: 16px;
            padding: 24px;
            max-width: 480px;
            width: 90%;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            animation: slideUp 0.3s ease-out;
          }

          @keyframes slideUp {
            from {
              opacity: 0;
              transform: translateY(20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .consent-header {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 20px;
          }

          .consent-icon {
            font-size: 32px;
          }

          .consent-header h3 {
            margin: 0;
            font-size: 20px;
            font-weight: 600;
            color: #1a1a2e;
          }

          .consent-content {
            margin-bottom: 24px;
          }

          .consent-description {
            color: #555;
            line-height: 1.6;
            margin-bottom: 20px;
          }

          .consent-notice {
            background: #f8f9fa;
            border-radius: 12px;
            padding: 16px;
          }

          .consent-notice h4 {
            margin: 0 0 12px 0;
            font-size: 14px;
            font-weight: 600;
            color: #333;
          }

          .consent-notice ul {
            list-style: none;
            padding: 0;
            margin: 0;
          }

          .consent-notice li {
            padding: 8px 0;
            border-bottom: 1px solid #e9ecef;
          }

          .consent-notice li:last-child {
            border-bottom: none;
            padding-bottom: 0;
          }

          .consent-notice strong {
            display: block;
            color: #1a1a2e;
            font-size: 14px;
            margin-bottom: 4px;
          }

          .consent-notice p {
            margin: 0;
            color: #666;
            font-size: 13px;
          }

          .consent-checkbox {
            margin-top: 16px;
          }

          .consent-checkbox label {
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
            color: #555;
            font-size: 14px;
          }

          .consent-checkbox input[type="checkbox"] {
            width: 18px;
            height: 18px;
            accent-color: #4f46e5;
          }

          .consent-actions {
            display: flex;
            gap: 12px;
            justify-content: flex-end;
          }

          .consent-actions .btn {
            padding: 12px 24px;
            border-radius: 8px;
            font-weight: 500;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .btn-secondary {
            background: #f1f5f9;
            border: 1px solid #e2e8f0;
            color: #475569;
          }

          .btn-secondary:hover {
            background: #e2e8f0;
          }

          .btn-primary {
            background: #4f46e5;
            border: none;
            color: white;
          }

          .btn-primary:hover {
            background: #4338ca;
          }

          .btn-primary:focus {
            outline: 2px solid #a5b4fc;
            outline-offset: 2px;
          }
        `}</style>
      </div>
    </div>
  )
}
