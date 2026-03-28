---
phase: 3
plan: 1
name: "voice-ai-integration"
type: "feature"
autonomous: false
wave: 1
depends_on: ["phase-02-plan-01"]

# Context
@project_context: PROJECT.md
@stack: research/STACK.md

# Requirements
requirements:
  - VOICE-03
  - VOICE-04

# Objectives
objective: |
  Add conversational AI interviewer with real-time voice responses using Deepgram Aura-2 TTS.
  Users can have back-and-forth voice conversations with the AI, receive per-question scoring,
  and experience adaptive interview flows based on their answers.

# Success Criteria
success_criteria:
  - User can have back-and-forth voice conversation with AI interviewer
  - AI responds naturally with appropriate follow-up questions
  - Per-question scoring is displayed during the interview
  - Interview flows adapt based on user's answers

---

## Context

### What We're Building
Phase 3 completes the voice interview loop by adding:
1. **TTS (Text-to-Speech):** Deepgram Aura-2 for AI voice responses
2. **Conversation loop:** AI asks questions, user responds, AI follows up
3. **Per-question scoring:** Real-time evaluation after each answer
4. **Adaptive flow:** AI adjusts questions based on user performance

### Why Deepgram Aura-2
From STACK.md research:
- ~400ms latency (integrates with Nova-3 STT)
- Sentence-level chunked synthesis for fast first-byte
- Multiple voice options for interviewer personas
- Cost-effective at $0.004/min output
- 19ms time-to-first-byte for streaming

### Architecture
```
Browser → Deepgram STT → Backend (LLM) → Deepgram TTS → Browser
     ↑                                                           ↓
     └───────────────────────────────────────────────────────────┘
```

---

## Tasks

### Task 1: Deepgram TTS Integration
**Type:** auto
**Files:** `backend/voice_tts.py`, `backend/main.py`

**Implementation:**
1. Create `backend/voice_tts.py` with:
   - Deepgram Aura-2 WebSocket client
   - Sentence-level synthesis
   - Streaming audio output
   - Voice options (multiple interviewer personas)

2. Add to `main.py`:
   - TTS endpoint for generating AI responses
   - Streaming audio endpoint

### Task 2: Conversation Manager
**Type:** auto
**Files:** `backend/conversation_manager.py`, `backend/interview_flow.py`

**Implementation:**
1. Create conversation manager with:
   - Track conversation state
   - Generate contextual follow-up questions
   - Handle conversation flow logic

2. Integrate with interview_flow:
   - Add voice mode to sessions
   - Store voice transcripts with answers
   - Trigger scoring after each answer

### Task 3: Per-Question Scoring Display
**Type:** auto
**Files:** `frontend/src/components/ScoreDisplay.jsx`, `frontend/src/page/MockInterview.jsx`

**Implementation:**
1. Create ScoreDisplay component:
   - Shows score after each answer
   - Dimension breakdown (Content, Communication, Technical, Confidence)
   - Visual feedback (color-coded)

2. Update MockInterview:
   - Request scoring after final transcript
   - Display scores alongside AI response

### Task 4: Adaptive Question Flow
**Type:** auto
**Files:** `backend/conversation_manager.py`, `backend/question_gen.py`

**Implementation:**
1. Add adaptive logic:
   - Track user's strong/weak areas
   - Ask follow-up questions on weak areas
   - Provide encouraging responses on strong areas
   - Difficulty adjustment based on performance

2. Update question generation:
   - Contextual question generation
   - Follow-up based on previous answers

### Task 5: TTS Audio Playback
**Type:** auto
**Files:** `frontend/src/hooks/useAudioPlayback.js`, `frontend/src/page/MockInterview.jsx`

**Implementation:**
1. Create audio playback hook:
   - Stream TTS audio from backend
   - Play audio with low latency
   - Handle interruptions (user starts speaking)

2. Update MockInterview:
   - Play AI responses as audio
   - Show AI text while speaking
   - Allow interruption

### Task 6: Voice Interview Verification
**Type:** checkpoint:human-verify
**Verification:**
1. Start backend: `cd backend && uvicorn main:app --reload`
2. Start frontend: `cd frontend && pnpm dev`
3. Open browser DevTools
4. Start voice interview
5. Speak answer to a question
6. Verify:
   - AI responds with voice within 2 seconds
   - Per-question score appears
   - Conversation flows naturally
   - Can interrupt AI to speak

---

## Technical Notes

### TTS Configuration
- Model: Aura-2 (aura-2-nova)
- Sample rate: 24000 Hz
- Encoding: LINEAR16 (raw PCM)
- Streaming: chunked synthesis

### WebSocket Protocol (TTS)
```json
// Client → Server
{"type": "speak", "text": "Tell me about your experience..."}
{"type": "stop"} // Interrupt current speech

// Server → Client
{"type": "audio", "data": "<base64 PCM>", "is_final": false}
{"type": "audio", "data": "<base64 PCM>", "is_final": true}
```

### Conversation State
```python
{
    "current_question": {...},
    "answered": True,
    "last_answer": "I led a team of 5...",
    "score": {"content": 8, "communication": 7, ...},
    "performance_summary": {...},
    "next_question_type": "follow_up"
}
```

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `backend/voice_tts.py` | Create | Deepgram Aura-2 TTS client |
| `backend/conversation_manager.py` | Create | Voice conversation logic |
| `backend/main.py` | Modify | Add TTS endpoints |
| `backend/interview_flow.py` | Modify | Add voice mode support |
| `backend/requirements.txt` | Modify | Add deepgram-tts if needed |
| `frontend/src/hooks/useAudioPlayback.js` | Create | TTS audio playback hook |
| `frontend/src/components/ScoreDisplay.jsx` | Create | Per-question score display |
| `frontend/src/page/MockInterview.jsx` | Modify | Add TTS playback, scoring |

---

## Key Decisions Made

1. **Server-side TTS:** Generate audio on backend for consistency and caching
2. **Interruptible playback:** User can start speaking to interrupt AI
3. **Per-question scoring:** Show scores immediately for learning feedback
4. **Adaptive difficulty:** Adjust question difficulty based on performance
