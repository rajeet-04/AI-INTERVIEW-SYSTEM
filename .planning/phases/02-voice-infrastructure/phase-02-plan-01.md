---
phase: 2
plan: 1
name: "voice-infrastructure"
type: "feature"
autonomous: false
wave: 1
depends_on: []

# Context
@project_context: PROJECT.md
@stack: research/STACK.md

# Requirements
requirements:
  - VOICE-01
  - VOICE-02

# Objectives
objective: |
  Implement real-time voice infrastructure for AI interviews using Deepgram Nova-3 STT.
  Users can initiate voice-based mock interviews with real-time transcription and 
  audio streaming. This is the foundation for conversational AI interviews in Phase 3.

# Success Criteria
success_criteria:
  - User can initiate voice-based mock interviews from the interview page
  - Real-time speech-to-text transcription appears during the interview
  - User consent dialog appears before any voice recording begins
  - Audio streaming maintains sub-2 second latency for natural conversation

---

## Context

### What We're Building
Phase 2 establishes the voice infrastructure layer. We need:
1. **Backend:** WebSocket endpoint for audio streaming + Deepgram integration
2. **Frontend:** Audio capture, streaming, real-time transcription display
3. **Consent flow:** User must explicitly consent before any recording

### Why Deepgram Nova-3
From STACK.md research:
- ~298ms latency (lowest among providers)
- 4.1% WER (best English accuracy)
- Native WebSocket streaming with sentence-level interim results
- "TURNING POINT" feature for natural interruption handling

### Architecture
```
Browser (AudioWorklet) → WebSocket → Backend → Deepgram WebSocket
                    ↑                    ↓
                    ←── Transcript ←─────┘
```

---

## Tasks

### Task 1: Backend Deepgram Integration
**Type:** auto
**Files:** `backend/voice_stt.py`, `backend/main.py`

**Implementation:**
1. Create `backend/voice_stt.py` with:
   - Deepgram WebSocket client for streaming STT
   - Audio buffer management for chunked streaming
   - Transcription result handler with interim results

2. Add to `main.py`:
   - WebSocket endpoint `/ws/voice/{session_id}`
   - Handle audio stream routing to Deepgram
   - Return transcriptions back to client

### Task 2: Consent Dialog Component
**Type:** auto
**Files:** `frontend/src/components/VoiceConsent.jsx`

**Implementation:**
1. Create consent dialog component with:
   - Clear explanation of voice recording
   - Microphone permission notice
   - Start/Cancel buttons
   - Remembers consent for session

2. Integrate into MockInterview page

### Task 3: Frontend Audio Streaming
**Type:** auto
**Files:** `frontend/src/hooks/useVoiceStream.js`, `frontend/src/page/MockInterview.jsx`

**Implementation:**
1. Create `useVoiceStream` hook with:
   - AudioWorklet for raw PCM capture (not MediaRecorder)
   - WebSocket connection management
   - Real-time transcript display
   - VAD (voice activity detection) using Silero

2. Update MockInterview to use voice streaming

### Task 4: Real-time Transcript Display
**Type:** auto
**Files:** `frontend/src/components/VoiceTranscript.jsx`, `frontend/src/page/MockInterview.jsx`

**Implementation:**
1. Create transcript display component with:
   - Live transcription display
   - Interim results shown differently
   - Finalized text styling
   - Smooth scroll to latest

### Task 5: Backend Voice Session Management
**Type:** auto
**Files:** `backend/voice_session.py`, `backend/main.py`, `backend/interview_flow.py`

**Implementation:**
1. Create voice session management:
   - Track active voice sessions
   - Handle session cleanup
   - Integrate with interview flow

2. Add voice session endpoints

### Task 6: Latency Verification
**Type:** checkpoint:human-verify
**Verification:**
1. Start backend: `cd backend && uvicorn main:app --reload`
2. Start frontend: `cd frontend && pnpm dev`
3. Open browser DevTools → Network tab
4. Initiate voice interview
5. Speak and measure time from speech to transcription appearance
6. Verify latency is under 2 seconds

---

## Technical Notes

### Audio Format
- Sample rate: 16000 Hz (Deepgram requirement)
- Channels: 1 (mono)
- Bit depth: 16-bit PCM
- Use AudioContext + AudioWorklet for capture

### WebSocket Protocol
```json
// Client → Server (audio)
{"type": "audio", "data": "<base64 PCM>"}

// Server → Client (transcript)
{"type": "transcript", "text": "...", "is_final": true/false}

// Server → Client (error)
{"type": "error", "message": "..."}
```

### Deepgram SDK
Use `deepgram-sdk` package:
```python
from deepgram import Deepgram

dg_client = Deepgram(os.getenv("DEEPGRAM_API_KEY"))
```

### Environment Variables Needed
- `DEEPGRAM_API_KEY` - Deepgram API key for STT

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `backend/voice_stt.py` | Create | Deepgram WebSocket STT client |
| `backend/voice_session.py` | Create | Voice session management |
| `backend/main.py` | Modify | Add WebSocket endpoint |
| `backend/interview_flow.py` | Modify | Add voice mode support |
| `backend/.env` | Modify | Add DEEPGRAM_API_KEY |
| `backend/requirements.txt` | Modify | Add deepgram-sdk |
| `frontend/src/hooks/useVoiceStream.js` | Create | Audio streaming hook |
| `frontend/src/components/VoiceConsent.jsx` | Create | Consent dialog |
| `frontend/src/components/VoiceTranscript.jsx` | Create | Live transcript display |
| `frontend/src/page/MockInterview.jsx` | Modify | Add voice interview mode |

---

## Key Decisions Made

1. **AudioWorklet over MediaRecorder:** MediaRecorder uses compressed formats requiring decode. AudioWorklet provides raw PCM directly.

2. **Server-side Deepgram routing:** All audio goes through backend for API key security and session management.

3. **Interim results displayed:** Show interim (not yet final) transcriptions for perceived lower latency.

4. **Session-scoped consent:** User consents once per interview session, not per question.
