# Architecture Patterns: AI Interview System

**Project:** AI Interview System  
**Researched:** 2026-03-26  
**Confidence:** MEDIUM-HIGH (based on production implementations and industry patterns)

## Executive Summary

AI interview systems require a multi-layered architecture that separates real-time voice processing from business logic. The core challenge is orchestrating three AI stages (Speech-to-Text, LLM processing, Text-to-Speech) while maintaining interview state across multiple rounds. Based on production implementations like Evaluet and Interview Live, the recommended architecture uses WebSocket connections for real-time audio streaming with a modular service layer that keeps AI providers swappable.

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (React)                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ Interview   │  │ Audio       │  │ Transcript  │  │ Score/History       │  │
│  │ Session UI  │  │ Visualizer  │  │ Display     │  │ Dashboard           │  │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘  │
└─────────┼────────────────┼───────────────┼───────────────────┼─────────────┘
          │                │               │                   │
          │ HTTP/WebSocket │               │                   │
          ▼                ▼               ▼                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BACKEND (FastAPI)                                   │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                         API Layer (REST + WebSocket)                   │  │
│  │  /interviews, /evaluate, /resume, /code, /questions/{role}            │  │
│  └──────────────────────────────────┬────────────────────────────────────┘  │
│                                     │                                        │
│  ┌──────────────────────────────────▼────────────────────────────────────┐  │
│  │                      Service Layer                                      │  │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────────────────┐   │  │
│  │  │ Interview    │ │ Evaluation  │ │ Resume      │ │ Code Review    │   │  │
│  │  │ Session Svc  │ │ Service     │ │ Service     │ │ Service        │   │  │
│  │  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘ └───────┬────────┘   │  │
│  │         │                │               │                │            │  │
│  │  ┌──────▼────────────────────────────────────────────────────────────┐  │  │
│  │  │              Interview State Manager                              │  │  │
│  │  │  - Current question, round, elapsed time                          │  │  │
│  │  │  - Answer history, partial transcripts                            │  │  │
│  │  │  - Scoring context for multi-round flows                          │  │  │
│  │  └──────────────────────────┬─────────────────────────────────────┘  │  │
│  └──────────────────────────────┼────────────────────────────────────────┘  │
└─────────────────────────────────┼──────────────────────────────────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  Real-Time      │    │  AI Provider     │    │  Database       │
│  Voice Pipeline │    │  Integration     │    │  (SQLite)      │
│  ┌───────────┐  │    │  ┌───────────┐  │    │  ┌───────────┐  │
│  │ WebSocket │  │    │  │ OpenAI    │  │    │  │ Sessions  │  │
│  │ Gateway   │  │    │  │ GPT-4o   │  │    │  │ Transcripts│  │
│  └─────┬─────┘  │    │  └─────┬─────┘  │    │  │ Scores    │  │
│        │        │    │        │        │    │  │ Users     │  │
│  ┌─────▼─────┐  │    │  ┌─────▼─────┐  │    │  └───────────┘  │
│  │ STT       │  │    │  │ TTS       │  │    └─────────────────┘
│  │ (Deepgram/│  │    │  │ (Optional)│  │
│  │  Whisper) │  │    │  │           │  │
│  └───────────┘  │    │  └───────────┘  │
└─────────────────┘    └─────────────────┘
```

## Component Boundaries

### 1. API Layer (Entry Point)
**Responsibility:** HTTP request handling, WebSocket connection management, request validation

| Component | Talks To | Protocol |
|-----------|----------|----------|
| REST endpoints | Service Layer | Internal |
| WebSocket Gateway | Voice Pipeline, Frontend | WebSocket |
| Auth middleware | User store | Internal |

**Key endpoints:**
- `POST /evaluate` — Text answer evaluation
- `POST /resume` — Resume analysis  
- `POST /code` — Code review
- `GET /questions/{role}` — Question generation
- `WS /ws/interview/{session_id}` — Real-time interview
- `GET /history` — Interview history
- `POST /reminders` — Email notifications

### 2. Service Layer (Business Logic)
**Responsibility:** Orchestrating AI calls, applying business rules, coordinating state

```
services/
├── interview_session.py    # Multi-round flow orchestration
├── evaluation.py           # Answer scoring and feedback
├── resume_analysis.py      # Resume parsing and scoring
├── code_review.py          # Code evaluation logic
├── question_generator.py   # Role-specific question bank
└── notification.py         # Email reminder service
```

**Separation principle:** Services contain NO HTTP/WebSocket code. They receive data, apply logic, return results.

### 3. Interview State Manager (Critical Component)
**Responsibility:** Maintaining interview session state across multiple rounds

```python
# State machine for interview flow
class InterviewState:
    session_id: str
    current_round: int
    total_rounds: int
    phase: Literal["intro", "question", "answering", "evaluating", "complete"]
    current_question: Optional[Question]
    answer_history: List[QAPair]
    partial_transcript: str
    start_time: datetime
    role: str
    difficulty: str
```

**State transitions:**
```
intro → question → answering → evaluating → (next round or complete)
                              ↑______________|
```

### 4. Real-Time Voice Pipeline
**Responsibility:** Streaming audio processing for voice interviews

```
┌─────────────────────────────────────────────────────────────────┐
│                    Real-Time Voice Pipeline                      │
│                                                                  │
│  User Audio ──► WebSocket ──► STT ──► LLM ──► TTS ──► AI Audio │
│      ▲                                                        │
│      │                                                        │
│  16kHz PCM    Bidirectional streaming with turn-taking detection│
└─────────────────────────────────────────────────────────────────┘
```

**Components:**
- **STT Layer:** Deepgram (streaming with VAD) or Whisper API
- **LLM Layer:** GPT-4o-mini for conversation + evaluation
- **TTS Layer:** OpenAI TTS or ElevenLabs (optional, for voice responses)

### 5. Evaluation Engine
**Responsibility:** Scoring answers against rubrics, generating feedback

```python
# Rubric-based evaluation structure
class EvaluationRubric:
    dimensions: List[Dimension]  # e.g., clarity, relevance, examples
    weights: Dict[str, float]
    scoring_scale: Tuple[int, int]  # e.g., 1-5

class EvaluationResult:
    overall_score: float
    dimension_scores: Dict[str, float]
    strengths: List[str]
    improvements: List[str]
    examples: Dict[str, str]  # dimension -> supporting quote
```

## Data Flow

### Flow 1: Text-Based Interview (Existing)
```
Frontend → API Layer → Evaluation Service → OpenAI → Response → Database → Frontend
```

1. User submits text answer via POST /evaluate
2. API validates and passes to Evaluation Service
3. Service constructs prompt with rubric, calls OpenAI
4. Response parsed into structured scores
5. Results stored in SQLite
6. Frontend displays feedback

### Flow 2: Voice Interview (New)
```
┌────────────────────────────────────────────────────────────────────────┐
│                     Voice Interview Data Flow                          │
│                                                                         │
│  User ──mic──► Browser ──WS──► Gateway ──► STT ──► Transcript         │
│                                              │                         │
│                                              ▼                         │
│                                           LLM ──► Response             │
│                                              │                         │
│                                              ▼                         │
│   UI ◄── Display ◄── Transcription ◄─── TTS ◄─── Audio               │
│                                              │                         │
│                                              ▼                         │
│                                        Database (persist)              │
└────────────────────────────────────────────────────────────────────────┘
```

**Critical path for latency:**
1. Stream STT results to frontend immediately (partial transcripts)
2. Send complete utterances to LLM
3. Stream LLM tokens to TTS
4. Play TTS audio chunks as generated (don't wait for complete response)

### Flow 3: Multi-Round Interview
```
Round 1: Question → Answer → Evaluate → Score
    │
    └──► Round 2: Question → Answer → Evaluate → Score
              │
              └──► Round N: ... → Final Score → Summary
```

**State persistence at each checkpoint:**
- After each question: Save question, answer, partial score
- After each round: Aggregate scores, update context for next round
- At completion: Final summary, overall score, stored for history

## Component Build Order

Based on dependencies, the recommended build sequence:

### Phase 1: Foundation (No new AI)
```
1. Interview State Manager
   - Session creation/retrieval
   - Round tracking
   - Answer history persistence
   
2. API Layer Extensions
   - /history endpoint
   - /sessions/{id} endpoint
   - Multi-round POST /interviews
```

**Why first:** Everything depends on session state. Without this, can't track multi-round progress.

### Phase 2: Voice Infrastructure
```
3. WebSocket Gateway
   - Connection management
   - Audio chunk routing
   - Turn-taking state machine
   
4. STT Integration
   - Deepgram WebSocket streaming
   - Partial transcript handling
   - Final transcript delivery
```

**Why second:** Voice is the most complex new piece. Build the transport layer before integrating AI.

### Phase 3: Voice AI Integration
```
5. Voice Interview Service
   - STT → LLM pipeline
   - Question delivery via TTS
   - Real-time evaluation
   
6. Evaluation Engine (Enhanced)
   - Rubric-based scoring
   - Multi-dimensional feedback
   - Score aggregation across rounds
```

**Why third:** Depends on state manager and WebSocket working correctly.

### Phase 4: Supporting Features
```
7. Notification Service
   - Email reminder scheduling
   - Interview completion alerts
   
8. Progress Dashboard
   - Historical scores visualization
   - Improvement tracking
```

**Why last:** Depends on all other components being stable.

## FastAPI Structure Recommendation

Based on research, the project should evolve to this structure:

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app, lifespan
│   ├── config.py               # Settings via pydantic-settings
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── deps.py             # Dependency injection
│   │   └── v1/
│   │       ├── router.py       # Versioned router
│   │       ├── auth.py         # Login, signup
│   │       ├── evaluate.py     # /evaluate endpoints
│   │       ├── resume.py       # /resume endpoints
│   │       ├── code.py         # /code endpoints
│   │       ├── questions.py     # /questions endpoints
│   │       ├── interviews.py    # Interview session management
│   │       └── history.py      # Progress tracking
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── evaluation.py
│   │   ├── resume_analysis.py
│   │   ├── code_review.py
│   │   ├── question_generator.py
│   │   ├── interview_session.py
│   │   ├── voice_pipeline.py   # STT/LLM/TTS orchestration
│   │   ├── scoring.py          # Rubric-based evaluation
│   │   └── notification.py
│   │
│   ├── state/
│   │   ├── __init__.py
│   │   ├── session.py          # InterviewState dataclass
│   │   └── manager.py          # SessionManager (in-memory + DB)
│   │
│   ├── websocket/
│   │   ├── __init__.py
│   │   ├── connection.py        # WebSocket connection manager
│   │   └── handlers.py          # Message type routing
│   │
│   ├── db/
│   │   ├── __init__.py
│   │   ├── database.py         # SQLite connection
│   │   ├── models.py            # SQLAlchemy models
│   │   └── repositories.py     # Data access layer
│   │
│   └── schemas/
│       ├── __init__.py
│       ├── user.py
│       ├── interview.py
│       ├── evaluation.py
│       └── question.py
│
├── requirements.txt
└── alembic/                    # Database migrations (when ready)
```

## Database Schema Extensions

For multi-round interviews and history tracking:

```sql
-- Interview Sessions
CREATE TABLE interview_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL,
    total_rounds INTEGER DEFAULT 5,
    current_round INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',  -- pending, active, completed
    created_at TIMESTAMP,
    completed_at TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Interview Questions
CREATE TABLE interview_questions (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    round_number INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    question_type TEXT,  -- behavioral, technical, situational
    FOREIGN KEY (session_id) REFERENCES interview_sessions(id)
);

-- User Answers
CREATE TABLE user_answers (
    id TEXT PRIMARY KEY,
    question_id TEXT NOT NULL,
    answer_text TEXT,
    transcript_text TEXT,  -- For voice interviews
    created_at TIMESTAMP,
    FOREIGN KEY (question_id) REFERENCES interview_questions(id)
);

-- Evaluation Results
CREATE TABLE evaluations (
    id TEXT PRIMARY KEY,
    answer_id TEXT NOT NULL,
    overall_score REAL,
    dimension_scores TEXT,  -- JSON: {"clarity": 4, "relevance": 5}
    strengths TEXT,
    improvements TEXT,
    feedback TEXT,
    created_at TIMESTAMP,
    FOREIGN KEY (answer_id) REFERENCES user_answers(id)
);

-- Interview History View (for dashboard)
CREATE VIEW interview_history AS
SELECT 
    s.id, s.role, s.status, s.created_at, s.completed_at,
    COUNT(q.id) as total_questions,
    AVG(e.overall_score) as avg_score
FROM interview_sessions s
LEFT JOIN interview_questions q ON s.id = q.session_id
LEFT JOIN user_answers a ON q.id = a.question_id
LEFT JOIN evaluations e ON a.id = e.answer_id
GROUP BY s.id;
```

## Anti-Patterns to Avoid

### 1. Monolithic Voice Handler
**Bad:** Put all STT/LLM/TTS logic in one coroutine
**Why:** Impossible to debug, test, or swap providers
**Instead:** Separate into distinct services with clear interfaces

### 2. Synchronous AI Calls in Request Path
**Bad:** `await openai.chat.completions.create()` blocking the response
**Why:** Timeout issues, poor UX, no streaming
**Instead:** Stream responses, use background tasks for non-critical processing

### 3. Storing Only Final Transcripts
**Bad:** Only save completed interview transcripts
**Why:** Can't provide real-time feedback, debugging impossible
**Instead:** Stream and store partial transcripts, maintain audit trail

### 4. Hardcoded Rubric Weights
**Bad:** `score = clarity * 0.3 + relevance * 0.7`
**Why:** Can't adjust per role, can't learn from feedback
**Instead:** Store rubrics in database, allow configuration per interview type

## Scalability Considerations

| Scale | Challenge | Solution |
|-------|-----------|----------|
| 10 concurrent interviews | WebSocket connections | Single FastAPI instance fine |
| 100 concurrent | STT API costs | Deepgram batch pricing, cache transcripts |
| 1000 concurrent | LLM inference | Groq for fast inference, queue with Celery |
| Global users | Latency | Regional STT endpoints, CDN for static |

**MVP assumption:** SQLite handles 100-1000 users. Migrate to PostgreSQL when needed.

## Sources

- **Voice AI Architecture:** [47Billion - Real-Time Voice AI for Mock Interviews](https://47billion.com/blog/building-real-time-voice-ai-for-mock-interviews-architecture-challenges-and-lessons-learned/) (HIGH confidence)
- **Low Latency Voice Agent:** [Fajarix - Build Low Latency Voice Agent](https://fajarix.com/blog/build-low-latency-voice-agent-a-production-architecture-guide) (HIGH confidence)
- **Sub-Second Voice AI:** [Evaluet Case Study - Medium](https://medium.com/@rishabh1s/how-i-built-a-sub-second-voice-ai-interviewer-and-what-it-took-to-get-there-da07b9ba704a) (MEDIUM confidence - developer blog)
- **Real-Time STT Pipeline:** [PreOCR - Real-Time STT Pipeline](https://preocr.io/blog/realtime-stt-pipeline-websocket-kafka-rabbitmq-whisper) (MEDIUM confidence)
- **FastAPI Structure:** [DEV Community - FastAPI Project Structure](https://dev.to/1amkaizen/how-to-structure-a-fastapi-project-the-right-way-4ho4) (HIGH confidence)
- **Interview Scoring:** [Karat - Human + AI Technical Interview Rubrics](https://karat.com/resource/human-ai-technical-interview-rubrics/) (HIGH confidence - enterprise source)
