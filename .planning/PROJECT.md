# AI Interview System

## What This Is

An AI-powered interview preparation platform that helps candidates practice for job interviews through mock interviews, resume analysis, and coding challenges. Users can generate role-specific questions, receive AI feedback on their answers, analyze their resume against job requirements, and practice coding problems.

## Core Value

Help job candidates improve their interview performance through AI-powered practice and feedback.

## Requirements

### Validated

- ✓ Interview answer evaluation via OpenAI — existing
- ✓ Resume analysis via OpenAI — existing
- ✓ Code review/evaluation via OpenAI — existing
- ✓ Role-specific question generation — existing
- ✓ User authentication (login/signup) — existing

### Active

- [ ] Add real-time speech-to-text for voice interviews
- [ ] Implement multi-round interview flows
- [ ] Add interview history and progress tracking
- [ ] Integrate with video conferencing for live practice
- [ ] Add interview scoring rubrics
- [ ] Mobile-responsive UI improvements
- [ ] Email notification system for interview reminders

### Out of Scope

- Job posting and candidate matching — Not the core value proposition
- ATS integration — Too enterprise-focused for MVP
- Live interview with real recruiters — Privacy/security concerns for MVP
- Payment processing — Adding billing complexity before validating product-market fit

## Context

**Technical Stack (existing):**
- Backend: Python/FastAPI
- Frontend: React (Vite)
- AI: OpenAI GPT-4o-mini
- Database: SQLite (interview.db)

**Existing Features:**
- `/evaluate` — POST endpoint for interview answer evaluation
- `/resume` — POST endpoint for resume analysis
- `/code` — POST endpoint for code evaluation
- `/questions/{role}` — GET endpoint for generating interview questions
- Authentication router with login/signup

**Frontend Pages:**
- Home, MockInterview, ResumeCheck, Dashboard, CodingInterview, Login

## Constraints

- **Tech Stack**: Python/FastAPI backend, React frontend — Already decided
- **AI Provider**: OpenAI — Already integrated via API key
- **Database**: SQLite — Simple setup, low cost
- **Timeline**: No explicit timeline — iterative development

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| SQLite for database | Simple setup, no infrastructure needed | — Pending |
| OpenAI for AI features | Best available LLM for text evaluation | — Pending |
| React frontend | Standard modern SPA choice | — Pending |

---

*Last updated: 2026-03-26 after initialization*
