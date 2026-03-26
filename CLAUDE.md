<!-- GSD:project-start source:PROJECT.md -->
## Project

**AI Interview System**

An AI-powered interview preparation platform that helps candidates practice for job interviews through mock interviews, resume analysis, and coding challenges. Users can generate role-specific questions, receive AI feedback on their answers, analyze their resume against job requirements, and practice coding problems.

**Core Value:** Help job candidates improve their interview performance through AI-powered practice and feedback.

### Constraints

- **Tech Stack**: Python/FastAPI backend, React frontend — Already decided
- **AI Provider**: OpenAI — Already integrated via API key
- **Database**: SQLite — Simple setup, low cost
- **Timeline**: No explicit timeline — iterative development
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Executive Summary
## 1. Real-Time Voice Pipeline
### 1.1 Speech-to-Text (STT)
| Provider | Model | Latency | Price | Best For |
|----------|-------|---------|-------|----------|
| **Deepgram** | Nova-3 | ~298ms | $0.0043/min | Real-time production, English accuracy |
| **Google Cloud** | Chirp 3 | ~420ms | $0.016/min | 125+ languages, enterprise compliance |
| **AssemblyAI** | Universal-3 | ~356ms | $0.0065/min | Audio analytics, summarization |
| **Azure Speech** | Fast Transcription | ~500ms | ~$1/hour | Microsoft ecosystem integration |
- Lowest latency for real-time at ~298ms (sub-300ms threshold for natural conversation)
- Best English accuracy at 4.1% WER vs competitors at 5-8%
- Native WebSocket streaming with simple API
- Sentence-level interim results for real-time feedback
- "TURNING POINT" feature for natural interruption handling
### 1.2 Text-to-Speech (TTS)
| Provider | Model | Latency | Quality | Price |
|----------|-------|---------|--------|-------|
| **Deepgram** | Aura-2 | ~400ms | Good | ~$0.004/min output |
| **ElevenLabs** | v2 | ~800ms | Best | ~$0.30/min |
| **Cartesia** | Sonic | ~300ms | Excellent | ~$0.004/min |
| **Azure Speech** | Neural | ~300ms | Good | ~$1/hour |
- Integrates with Deepgram STT (single vendor, simpler billing)
- Sentence-level chunked synthesis enables fast first-byte
- Multiple voice options for interviewer personas
- Cost-effective at $0.004/min output
- 19ms time-to-first-byte for streaming
- True real-time optimized
- Excellent for conversational, interruptible responses
### 1.3 Voice Activity Detection (VAD)
| Library | Type | Performance | Best For |
|---------|------|------------|----------|
| **Silero VAD** | Open-source | Excellent | Self-hosted, cost-sensitive |
| **WebRTC VAD** | Open-source | Good | Lightweight, browser-side |
| **Deepgram** | Built-in | Excellent | Cloud-native pipeline |
- Free, open-source, CPU-efficient
- Pre-trained on 100+ languages
- Works in browser via WebAssembly
- Better than WebRTC's built-in VAD
### 1.4 Audio Streaming Architecture
## 2. Video Integration
### 2.1 Video SDK Comparison
| Provider | Type | Self-Host | Pre-built UI | Price | AI Agents |
|----------|------|-----------|--------------|-------|-----------|
| **LiveKit** | Open-source | Yes | No | $0.002/min | Yes (Agents framework) |
| **100ms** | Managed | No | Yes | $0.0045/min | No |
| **Agora** | Managed | No | Limited | ~$4/1000min | No |
| **Daily.co** | Managed | No | Yes | $0.004/min | Yes |
| **ZEGOCLOUD** | Managed | No | Yes | ~$3/1000min | Yes |
- **100ms:** Pre-built UI is convenient but locks you into their design
- **Agora:** Proprietary stack, complex pricing at scale
- **Daily.co:** Good but less flexible than LiveKit for AI agents
### 2.2 LiveKit Architecture
### 2.3 LiveKit Installation
# Server-side: Create room, generate tokens
### 2.4 Recording Sessions
# Use LiveKit's built-in recording
# Start composite recording (single video + audio mix)
## 3. Interview Scoring & Evaluation
### 3.1 Scoring Architecture
### 3.2 Scoring Rubric Structure
| Dimension | Weight | What It Measures |
|-----------|--------|------------------|
| Content Quality | 30% | Relevance, depth, examples |
| Communication | 25% | Clarity, conciseness, structure |
| Technical Depth | 25% | Accuracy, problem-solving |
| Confidence | 20% | Pace, filler words, tone |
### 3.3 Structured Evaluation Prompt
- Content Quality (30%): 
- Communication (25%):
- Technical Depth (25%):
- Confidence (20%):
- Role: {role}
- Question: {question}
- Transcript: {transcript}
### 3.4 Multi-Round Aggregation
## 4. Analytics & Progress Tracking
### 4.1 What to Track
- Interview date, duration, role type
- Questions asked and responses
- Per-dimension scores
- Overall score and scorecard
- Recording URL (if stored)
- Practice sessions over time
- Score trends per dimension
- Improvement areas identified
- Interview types attempted
- Words per minute (pace)
- Filler word frequency ("um", "uh", "like", "you know")
- Response length trends
- Question-to-response time
### 4.2 Database Schema Extension
### 4.3 Analytics Queries
# Score trends over time
# Dimension breakdown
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
## Sources
| Source | Confidence | Notes |
|--------|------------|-------|
| [Deepgram Nova-3](https://deepgram.com/product/nova-3) | HIGH | Official documentation |
| [LiveKit Agents](https://livekit.io/agents) | HIGH | Official documentation |
| [AI Interview System Architectures (Medium, March 2026)](https://medium.com/@sjasmeet438/i-built-an-ai-that-interviews-you-in-real-time-using-voice) | MEDIUM | Recent case studies |
| [Speko STT Benchmark](https://speko.ai/blog/best-stt-providers-2026) | MEDIUM | Independent benchmark, March 2026 |
| [Whisper vs Deepgram Comparison](https://whisperweb.dev/blog/whisper-vs-google-speech-to-text-vs-deepgram-comparison) | MEDIUM | Feb 2026 comparison |
| [Video SDK Comparison](https://www.pkgpulse.com/blog/livekit-vs-agora-vs-100ms-real-time-video-audio-sdks-2026) | MEDIUM | March 2026 comparison |
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
