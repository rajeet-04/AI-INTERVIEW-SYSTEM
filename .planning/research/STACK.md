# Technology Stack for AI Interview System Enhancements

**Project:** AI Interview System Enhancements  
**Researched:** 2026-03-26  
**Focus:** Real-time voice, video, scoring, and analytics components  
**Confidence:** MEDIUM-HIGH

> **Note:** This research covers NEW components only. Existing stack (Python/FastAPI, React/Vite, OpenAI GPT-4o-mini, SQLite) remains unchanged.

---

## Executive Summary

The 2025-2026 AI interview system landscape is dominated by **three architectural patterns**:

1. **Native Audio Models** (Gemini Live API, GPT-4o-audio) — handle STT + LLM + TTS in a single pipeline with native turn-taking detection
2. **Cascaded Pipeline** (Deepgram STT → LLM → Deepgram TTS) — more control, independent optimization per stage
3. **Video SDK Abstraction** (LiveKit, 100ms) — handles WebRTC complexity so you don't have to

**Recommended approach for this project:** Start with the cascaded pipeline (more control, proven) + LiveKit for video. Native audio models are maturing but have quota/pricing uncertainties.

---

## 1. Real-Time Voice Pipeline

### 1.1 Speech-to-Text (STT)

| Provider | Model | Latency | Price | Best For |
|----------|-------|---------|-------|----------|
| **Deepgram** | Nova-3 | ~298ms | $0.0043/min | Real-time production, English accuracy |
| **Google Cloud** | Chirp 3 | ~420ms | $0.016/min | 125+ languages, enterprise compliance |
| **AssemblyAI** | Universal-3 | ~356ms | $0.0065/min | Audio analytics, summarization |
| **Azure Speech** | Fast Transcription | ~500ms | ~$1/hour | Microsoft ecosystem integration |

**Recommendation:** Deepgram Nova-3  
**Confidence:** HIGH

**Why Deepgram:**
- Lowest latency for real-time at ~298ms (sub-300ms threshold for natural conversation)
- Best English accuracy at 4.1% WER vs competitors at 5-8%
- Native WebSocket streaming with simple API
- Sentence-level interim results for real-time feedback
- "TURNING POINT" feature for natural interruption handling

**NOT OpenAI Whisper:** Batch-only architecture disqualifies it for real-time. Whisper's 2-8 second latency makes it unsuitable for conversational AI.

**Installation:**
```bash
pip install deepgram-sdk
```

**Usage:**
```python
from deepgram import Deepgram

dg_client = Deepgram("YOUR_API_KEY")

async def stt_streaming():
    microphone = Microphone()
    dg_response = await dg_client.transcription.live(
        {"punctuate": True, "interim_results": True}
    )
    
    async def on_message(result, **kwargs):
        transcript = result.channel.alternatives[0].transcript
        if transcript:
            yield transcript
    
    dg_response.register_handler(dg_response.event_types.TRANSCRIPT_RECEIVED, on_message)
```

---

### 1.2 Text-to-Speech (TTS)

| Provider | Model | Latency | Quality | Price |
|----------|-------|---------|--------|-------|
| **Deepgram** | Aura-2 | ~400ms | Good | ~$0.004/min output |
| **ElevenLabs** | v2 | ~800ms | Best | ~$0.30/min |
| **Cartesia** | Sonic | ~300ms | Excellent | ~$0.004/min |
| **Azure Speech** | Neural | ~300ms | Good | ~$1/hour |

**Recommendation:** Deepgram Aura-2 (for consistency) or Cartesia Sonic (for latency)  
**Confidence:** MEDIUM

**Why Deepgram Aura-2:**
- Integrates with Deepgram STT (single vendor, simpler billing)
- Sentence-level chunked synthesis enables fast first-byte
- Multiple voice options for interviewer personas
- Cost-effective at $0.004/min output

**Why Cartesia Sonic:**
- 19ms time-to-first-byte for streaming
- True real-time optimized
- Excellent for conversational, interruptible responses

**If voice quality is paramount:** ElevenLabs at higher cost.

---

### 1.3 Voice Activity Detection (VAD)

| Library | Type | Performance | Best For |
|---------|------|------------|----------|
| **Silero VAD** | Open-source | Excellent | Self-hosted, cost-sensitive |
| **WebRTC VAD** | Open-source | Good | Lightweight, browser-side |
| **Deepgram** | Built-in | Excellent | Cloud-native pipeline |

**Recommendation:** Silero VAD (if self-hosting) or Deepgram built-in (if using Deepgram STT)  
**Confidence:** HIGH

**Why Silero VAD:**
- Free, open-source, CPU-efficient
- Pre-trained on 100+ languages
- Works in browser via WebAssembly
- Better than WebRTC's built-in VAD

```bash
pip install silero-vad
```

---

### 1.4 Audio Streaming Architecture

**Browser-side (React):**

```javascript
// Use AudioWorklet, NOT ScriptProcessorNode (deprecated)
// Sample rate: 16kHz for STT efficiency

class VoiceProcessor extends AudioWorkletProcessor {
  process(inputs, outputs) {
    const input = inputs[0];
    const channel = input[0];
    
    // Convert to 16-bit PCM
    const pcmBuffer = new Int16Array(channel.length);
    for (let i = 0; i < channel.length; i++) {
      pcmBuffer[i] = Math.max(-1, Math.min(1, channel[i])) * 0x7FFF;
    }
    
    // Send via WebSocket
    this.port.postMessage(pcmBuffer.buffer, [pcmBuffer.buffer]);
    return true;
  }
}

registerProcessor('voice-processor', VoiceProcessor);
```

**Backend (FastAPI):**

```python
from fastapi import WebSocket
import asyncio

@router.websocket("/ws/audio")
async def audio_stream(websocket: WebSocket):
    await websocket.accept()
    audio_buffer = bytearray()
    
    try:
        while True:
            chunk = await websocket.receive_bytes()
            audio_buffer.extend(chunk)
            
            # Process in batches (e.g., every 500ms of audio)
            if len(audio_buffer) >= 8000:  # ~500ms at 16kHz
                transcript = await process_audio(bytes(audio_buffer))
                await websocket.send_text(transcript)
                audio_buffer.clear()
    except WebSocketDisconnect:
        pass
```

**NOT MediaRecorder API:** MediaRecorder produces compressed WebM/Opus that requires decoding on backend. AudioWorklet produces raw PCM which is simpler to process.

---

## 2. Video Integration

### 2.1 Video SDK Comparison

| Provider | Type | Self-Host | Pre-built UI | Price | AI Agents |
|----------|------|-----------|--------------|-------|-----------|
| **LiveKit** | Open-source | Yes | No | $0.002/min | Yes (Agents framework) |
| **100ms** | Managed | No | Yes | $0.0045/min | No |
| **Agora** | Managed | No | Limited | ~$4/1000min | No |
| **Daily.co** | Managed | No | Yes | $0.004/min | Yes |
| **ZEGOCLOUD** | Managed | No | Yes | ~$3/1000min | Yes |

**Recommendation:** LiveKit  
**Confidence:** HIGH

**Why LiveKit:**
1. **Open-source Apache 2.0** — no vendor lock-in, self-hostable
2. **AI Agents framework** — built-in STT → LLM → TTS pipeline for voice AI
3. **Python SDK** — aligns with existing FastAPI backend
4. **React SDK** — aligns with existing frontend
5. **Cloud or self-hosted** — start managed, migrate to self-hosted later
6. **Sub-200ms latency** — good for real-time interaction

**Why NOT others:**
- **100ms:** Pre-built UI is convenient but locks you into their design
- **Agora:** Proprietary stack, complex pricing at scale
- **Daily.co:** Good but less flexible than LiveKit for AI agents

### 2.2 LiveKit Architecture

```
┌─────────────┐     WebRTC      ┌─────────────┐
│   Browser   │◄──────────────►│   LiveKit   │
│   (React)   │                │   Server    │
└─────────────┘                └─────────────┘
                                       │
                                       │ SIP/RTMP
                                       ▼
                               ┌─────────────┐
                               │   AI Voice  │
                               │   Agent     │
                               │ (LiveKit    │
                               │  Agents)    │
                               └─────────────┘
                                       │
                                       ▼
                               ┌─────────────┐
                               │  Deepgram   │
                               │  STT/TTS    │
                               └─────────────┘
```

### 2.3 LiveKit Installation

**Server (FastAPI):**

```bash
pip install livekit-api livekit
```

```python
from livekit import api

# Server-side: Create room, generate tokens
@lru_cache()
def create_video_token(user_id: str, room_name: str) -> str:
    token = api.AccessToken("api_key", "api_secret")
    token.with_identity(user_id)
    token.with_name(user_id)
    
    grant = api.VideoGrants(
        room_join=True,
        room=room_name,
    )
    token.with_grants(grant)
    return token.to_jwt()

@app.post("/video/token")
def get_video_token(user_id: str, room_name: str):
    return {"token": create_video_token(user_id, room_name)}
```

**Client (React):**

```bash
npm install @livekit/components-react @livekit/components-styles
```

```typescript
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';

function InterviewRoom({ token, roomName }) {
  return (
    <LiveKitRoom
      serverUrl="wss://your-livekit-server.com"
      token={token}
      connect={true}
    >
      <VideoConference />
    </LiveKitRoom>
  );
}
```

### 2.4 Recording Sessions

**For interview playback/review:**

```python
# Use LiveKit's built-in recording
from livekit import api

recording_service = api.RecordingService()

# Start composite recording (single video + audio mix)
await recording_service.start_composite(
    room_name="interview-123",
    layout=api.RecordingLayout.COMPONENT,
    output=api.RecordingOutput(
        protocol=api.RecordingProtocol.S3,
        s3=api.S3Output(bucket="your-bucket")
    )
)
```

---

## 3. Interview Scoring & Evaluation

### 3.1 Scoring Architecture

**Use existing GPT-4o-mini for scoring — no new AI needed.**

**Scoring Pipeline:**
```
1. Interview Complete
         ↓
2. Store transcript + audio timestamps
         ↓
3. Call GPT-4o-mini with structured rubric
         ↓
4. Return JSON scores + feedback
         ↓
5. Aggregate into overall scorecard
```

### 3.2 Scoring Rubric Structure

**Recommended rubric dimensions:**

| Dimension | Weight | What It Measures |
|-----------|--------|------------------|
| Content Quality | 30% | Relevance, depth, examples |
| Communication | 25% | Clarity, conciseness, structure |
| Technical Depth | 25% | Accuracy, problem-solving |
| Confidence | 20% | Pace, filler words, tone |

**Scale:** 1-5 with detailed anchor statements per level.

### 3.3 Structured Evaluation Prompt

```python
SCORING_PROMPT = """
You are an expert interview evaluator. Score the candidate's response based on the rubric below.

SCORING RUBRIC:
- Content Quality (30%): 
  5: Clear, relevant, specific examples, demonstrates deep understanding
  4: Good response with examples, minor gaps
  3: Adequate, lacks specificity or examples
  2: Vague, unclear relevance
  1: Off-topic or no substance

- Communication (25%):
  5: Clear, concise, well-structured, natural flow
  4: Generally clear, minor rambling
  3: Understandable but disorganized
  2: Difficult to follow
  1: Incomprehensible

- Technical Depth (25%):
  5: Accurate, thorough, shows expertise
  4: Mostly accurate, good depth
  3: Basic understanding only
  2: Significant gaps
  1: Incorrect or missing

- Confidence (20%):
  5: Assured, decisive, minimal filler
  4: Generally confident, minor uncertainty
  3: Some hesitation
  2: Uncertain, many filler words
  1: Highly hesitant or overly apologetic

INTERVIEW CONTEXT:
- Role: {role}
- Question: {question}
- Transcript: {transcript}

OUTPUT (JSON format):
{{
  "scores": {{
    "content_quality": {{"score": 1-5, "reasoning": "..."}},
    "communication": {{"score": 1-5, "reasoning": "..."}},
    "technical_depth": {{"score": 1-5, "reasoning": "..."}},
    "confidence": {{"score": 1-5, "reasoning": "..."}}
  }},
  "weighted_total": 1-5,
  "strengths": ["..."],
  "areas_for_improvement": ["..."],
  "specific_feedback": "..."
}}
"""
```

### 3.4 Multi-Round Aggregation

```python
def calculate_final_score(responses: list[dict]) -> dict:
    weights = {"content_quality": 0.30, "communication": 0.25, 
               "technical_depth": 0.25, "confidence": 0.20}
    
    final_scores = {}
    for dimension in weights:
        dimension_scores = [r["scores"][dimension]["score"] for r in responses]
        final_scores[dimension] = {
            "average": sum(dimension_scores) / len(dimension_scores),
            "trend": "improving" if dimension_scores[-1] > dimension_scores[0] else "stable"
        }
    
    final_scores["overall"] = sum(
        final_scores[dim]["average"] * weight 
        for dim, weight in weights.items()
    )
    
    return final_scores
```

---

## 4. Analytics & Progress Tracking

### 4.1 What to Track

**Interview History:**
- Interview date, duration, role type
- Questions asked and responses
- Per-dimension scores
- Overall score and scorecard
- Recording URL (if stored)

**Progress Tracking:**
- Practice sessions over time
- Score trends per dimension
- Improvement areas identified
- Interview types attempted

**Speech Analytics:**
- Words per minute (pace)
- Filler word frequency ("um", "uh", "like", "you know")
- Response length trends
- Question-to-response time

### 4.2 Database Schema Extension

```sql
-- Interview sessions
CREATE TABLE interviews (
    id INTEGER PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    role VARCHAR(100),
    interview_type VARCHAR(50), -- 'voice', 'video', 'text'
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    duration_seconds INTEGER,
    recording_url VARCHAR(500),
    overall_score DECIMAL(3,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Individual Q&A with scores
CREATE TABLE interview_responses (
    id INTEGER PRIMARY KEY,
    interview_id INTEGER REFERENCES interviews(id),
    question TEXT,
    response_transcript TEXT,
    content_quality_score DECIMAL(3,2),
    communication_score DECIMAL(3,2),
    technical_depth_score DECIMAL(3,2),
    confidence_score DECIMAL(3,2),
    speech_pace_wpm INTEGER,
    filler_word_count INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Aggregated progress
CREATE TABLE user_progress (
    id INTEGER PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    dimension VARCHAR(50),
    latest_score DECIMAL(3,2),
    best_score DECIMAL(3,2),
    trend VARCHAR(20), -- 'improving', 'stable', 'declining'
    updated_at TIMESTAMP
);
```

### 4.3 Analytics Queries

```python
# Score trends over time
@app.get("/analytics/progress/{user_id}")
def get_progress(user_id: int):
    progress = db.query("""
        SELECT 
            DATE(completed_at) as date,
            AVG(overall_score) as avg_score,
            COUNT(*) as interview_count
        FROM interviews
        WHERE user_id = ?
        GROUP BY DATE(completed_at)
        ORDER BY date
    """, user_id)
    return progress

# Dimension breakdown
@app.get("/analytics/dimensions/{user_id}")
def get_dimension_breakdown(user_id: int):
    breakdown = db.query("""
        SELECT 
            dimension,
            AVG(score) as avg_score,
            COUNT(*) as response_count
        FROM (
            SELECT 'content_quality' as dimension, content_quality_score as score
            FROM interview_responses ir
            JOIN interviews i ON ir.interview_id = i.id
            WHERE i.user_id = ?
            UNION ALL
            SELECT 'communication', communication_score
            FROM interview_responses ir
            JOIN interviews i ON ir.interview_id = i.id
            WHERE i.user_id = ?
            -- ... etc
        )
        GROUP BY dimension
    """, user_id, user_id)
    return breakdown
```

---

## 5. Complete Technology Recommendations

### Summary Table

| Component | Recommended | Version | Why |
|-----------|-------------|---------|-----|
| **STT (Voice)** | Deepgram Nova-3 | Latest | Lowest latency (~298ms), best English accuracy |
| **TTS (Voice)** | Deepgram Aura-2 | Latest | Integrates with STT, good quality |
| **VAD** | Silero VAD | Latest | Free, open-source, accurate |
| **Video SDK** | LiveKit | 1.0+ | Open-source, AI Agents framework, Python SDK |
| **Audio Streaming** | WebSocket + AudioWorklet | N/A | Browser-native, low-latency |
| **Scoring** | GPT-4o-mini (existing) | Latest | Already integrated, structured JSON output |
| **Analytics DB** | SQLite (existing) | Latest | Already in use, sufficient for MVP |
| **Progress Tracking** | SQLite + Python | Latest | Simple aggregation queries |

### NOT Recommended

| Option | Why Not |
|--------|---------|
| **OpenAI Whisper** | Batch-only, ~2-8s latency, unsuitable for real-time |
| **MediaRecorder API** | Compressed format requires decoding, AudioWorklet is better |
| **Agora** | Proprietary, complex pricing, overkill for MVP |
| **100ms** | Pre-built UI locks design, less flexible for AI integration |
| **WebRTC from scratch** | 6+ months of ICE/STUN/TURN work before product code |

---

## 6. Implementation Phases

### Phase 1: Voice Interview Core
- Deepgram Nova-3 for STT
- WebSocket + AudioWorklet for streaming
- Basic scoring with GPT-4o-mini

### Phase 2: Video Integration
- LiveKit for video conferencing
- Session recording
- Playback capability

### Phase 3: Scoring & Analytics
- Structured rubrics
- Multi-round aggregation
- Progress tracking dashboard

---

## Sources

| Source | Confidence | Notes |
|--------|------------|-------|
| [Deepgram Nova-3](https://deepgram.com/product/nova-3) | HIGH | Official documentation |
| [LiveKit Agents](https://livekit.io/agents) | HIGH | Official documentation |
| [AI Interview System Architectures (Medium, March 2026)](https://medium.com/@sjasmeet438/i-built-an-ai-that-interviews-you-in-real-time-using-voice) | MEDIUM | Recent case studies |
| [Speko STT Benchmark](https://speko.ai/blog/best-stt-providers-2026) | MEDIUM | Independent benchmark, March 2026 |
| [Whisper vs Deepgram Comparison](https://whisperweb.dev/blog/whisper-vs-google-speech-to-text-vs-deepgram-comparison) | MEDIUM | Feb 2026 comparison |
| [Video SDK Comparison](https://www.pkgpulse.com/blog/livekit-vs-agora-vs-100ms-real-time-video-audio-sdks-2026) | MEDIUM | March 2026 comparison |

---

*Last updated: 2026-03-26*
