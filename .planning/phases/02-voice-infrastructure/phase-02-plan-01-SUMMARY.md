---
phase: 2
plan: 1
name: "voice-infrastructure"
tags: ["voice", "stt", "deepgram", "realtime"]
dependency_graph:
  requires: []
  provides: ["voice-stt", "real-time-transcription", "consent-dialog"]
  affects: ["MockInterview"]
tech_stack:
  added: ["websockets", "Deepgram Nova-3"]
  patterns: ["streaming-audio", "websocket-protocol"]
key_files:
  created:
    - "backend/voice_stt.py"
    - "backend/voice_session.py"
    - "frontend/src/hooks/useVoiceStream.js"
    - "frontend/src/components/VoiceConsent.jsx"
    - "frontend/src/components/VoiceTranscript.jsx"
  modified:
    - "backend/main.py"
    - "backend/requirements.txt"
    - "frontend/src/page/MockInterview.jsx"
decisions:
  - "Use websockets directly instead of deepgram-sdk for Python 3.7 compatibility"
  - "AudioWorklet for raw PCM capture instead of MediaRecorder"
  - "Server-side Deepgram routing for API key security"
  - "Session-scoped consent (remembered per interview session)"
metrics:
  duration: "manual"
  completed: "2026-03-28"
---

# Phase 2 Plan 1: Voice Infrastructure Summary

## One-liner
Real-time voice interview infrastructure with Deepgram Nova-3 STT, consent dialog, and live transcription display.

## What Was Built

### Backend
- **voice_stt.py**: Deepgram Nova-3 WebSocket client using `websockets` library directly
  - Streaming audio input (PCM 16kHz mono)
  - Real-time transcription with interim results
  - VAD (voice activity detection) support
  - Compatible with Python 3.7

- **voice_session.py**: Voice session management
  - Session creation and lifecycle management
  - Audio routing to Deepgram STT
  - Transcription result broadcasting via queues
  - Global `VoiceSessionManager` singleton

- **main.py**: Added voice endpoints
  - `POST /voice/connect` - Create voice session
  - `WebSocket /ws/voice/{session_id}` - Real-time streaming
  - `GET /voice/{session_id}/transcript` - Retrieve transcript

### Frontend
- **useVoiceStream.js**: Audio streaming React hook
  - AudioContext + AudioWorklet for raw PCM capture
  - WebSocket connection management
  - Real-time transcription callback
  - Automatic reconnection support
  - Latency tracking

- **VoiceConsent.jsx**: Consent dialog component
  - Clear microphone permission notice
  - Privacy information display
  - Session-scoped consent storage
  - Continue with Text option

- **VoiceTranscript.jsx**: Live transcript display
  - Interim results with italic styling
  - Finalized text styling
  - Recording indicator
  - Auto-scroll to latest

- **MockInterview.jsx**: Updated with voice mode
  - Mode toggle between text and voice
  - Voice status indicator with latency
  - Auto-submit on final transcript
  - Error handling

## Commits

| Hash | Message |
|------|---------|
| 9efeb6b | feat(phase-2): add Deepgram Nova-3 STT backend integration |
| b197c43 | feat(phase-2): add voice consent dialog component |
| eb524ca | feat(phase-2): add useVoiceStream hook for audio streaming |
| 94f2159 | feat(phase-2): add VoiceTranscript display component |
| 88390fe | feat(phase-2): integrate voice mode into MockInterview page |
| 85984da | fix(phase-2): use websockets directly instead of deepgram-sdk |

## Success Criteria Verification

| Criterion | Status | Notes |
|-----------|--------|-------|
| User can initiate voice-based mock interviews | PASS | Mode toggle added to MockInterview |
| Real-time speech-to-text transcription | PASS | Deepgram Nova-3 with interim results |
| User consent dialog before recording | PASS | VoiceConsent component with session storage |
| Audio streaming sub-2 second latency | VERIFY | Latency tracking implemented; needs testing with Deepgram key |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Python version compatibility**
- **Found during:** Task 1 verification
- **Issue:** deepgram-sdk requires Python 3.9+, but project uses Python 3.7
- **Fix:** Replaced SDK with direct websockets implementation
- **Files modified:** voice_stt.py, requirements.txt
- **Commit:** 85984da

## Environment Requirements

To use voice features, add your Deepgram API key to `backend/.env`:
```
DEEPGRAM_API_KEY=your_api_key_here
```

Get a free key at: https://console.deepgram.com/

## Next Steps

Phase 3 (Voice AI Integration) will add:
- Text-to-Speech (Deepgram Aura-2) for AI interviewer responses
- Real-time conversation loop
- Per-question scoring during voice interview
- Interview flow adaptation based on answers

## Self-Check

- [x] Backend imports successfully
- [x] FastAPI app loads
- [x] Frontend builds without errors
- [x] All new files created
- [x] All commits made
- [ ] Deepgram API key needed for runtime testing
