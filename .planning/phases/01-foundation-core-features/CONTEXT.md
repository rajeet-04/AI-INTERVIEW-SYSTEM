# Phase 1: Foundation & Core Features - Context

**Gathered:** 2026-03-26
**Status:** Ready for planning
**Source:** Initial codebase analysis + requirements

---

<current_state>

## Codebase Analysis

### Backend (FastAPI)
- `main.py`: Single `/evaluate` endpoint, `/resume`, `/code`, `/questions/{role}` endpoints
- `database.py`: Basic SQLite with `users`, `interviews`, `coding` tables (minimal schema)
- `question_gen.py`: Returns raw text questions (not structured)
- `resume_ai.py`: Basic text analysis, returns raw text
- `prompts.py`: Simple single-score evaluation

### Frontend (React/Vite)
- `MockInterview.jsx`: Single Q&A chat, no multi-round support
- `Dashboard.jsx`: Hardcoded dummy data (5 interviews, scores 6-8)
- `ScoreGraph.jsx`: SVG bar chart with hardcoded sample data
- `ScoreCard.jsx`: Simple display component
- Routes: `/`, `/mock`, `/resume`, `/dashboard`, `/coding`, `/login`

### What's Missing (Phase 1 Requirements)
1. **Multi-round flow** - No session state, no round tracking
2. **Rubric scoring** - Only single 0-10 score, no 4-dimension breakdown
3. **Traceable scores** - No mapping of scores to transcript segments
4. **Interview history** - No persistence of completed sessions
5. **Progress dashboard** - Hardcoded data, no real metrics
6. **Resume keywords** - No target role keyword matching

</current_state>

<decisions>

## Implementation Strategy

### Database Design
- `interview_sessions` table: session metadata (id, user_id, role, status, rounds)
- `session_questions` table: questions per session (id, session_id, round, text, type)
- `session_answers` table: answers with timestamps (id, question_id, text, submitted_at)
- `evaluations` table: rubric scores + feedback (id, answer_id, 4 dimension scores, weighted_total, strengths, improvements, segment_mapping)

### Scoring Architecture
- **Weights:** Content (30%), Communication (25%), Technical Depth (25%), Confidence (20%)
- **Scale:** 1-5 per dimension, weighted average → 0-100 scale
- **Traceability:** Each score tied to specific answer_id + optional transcript segment

### Interview Flow State Machine
```
CREATED → ACTIVE → (QUESTION → ANSWERING → EVALUATING) × N → COMPLETED
                ↘                                      ↗
                   (early end via user action)
```

### Resume Analysis Enhancement
- Parse resume into structured sections (skills, experience, education)
- Accept target role as input parameter
- Compare against role-specific keyword bank
- Return: score, detected_skills, missing_keywords, suggestions

</decisions>

<scope>

## Phase 1 Scope

### Must Have (v1 MVP)
1. Multi-round interview sessions (3-5 rounds per session)
2. 4-dimension rubric scoring with traceable feedback
3. Interview history list (past sessions with scores)
4. Basic progress dashboard (real data from backend)
5. Resume analysis with role-specific keyword matching

### Out of Scope (Deferred)
- Voice interview (Phase 2)
- Video recording/replay (Phase 2)
- Email notifications (Phase 4)
- Advanced analytics/benchmarks (Phase 4)

</scope>

---

*Phase: 01-foundation-core-features*
*Context gathered: 2026-03-26*
