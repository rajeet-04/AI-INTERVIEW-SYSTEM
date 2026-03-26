# Project Research Summary

**Project:** AI Interview System
**Domain:** AI-Powered Interview Preparation Platform
**Researched:** 2026-03-26
**Confidence:** MEDIUM (STACK.md missing — see Gaps section)

## Executive Summary

This project targets the **candidate preparation** market — helping job seekers practice and improve before real interviews — which is distinct from enterprise hiring (B2B ATS screening). The core value proposition is realistic interview simulation with actionable feedback, not automated hiring decisions. The platform already has foundational features (question generation, answer evaluation, resume analysis, code evaluation, authentication), with active work focused on interview history tracking, speech-to-text for voice mode, scoring rubrics, and multi-round flows.

The recommended approach prioritizes a **streaming architecture for voice interviews** to achieve sub-2-second latency, modular service design for AI provider flexibility, and rubric-based evaluation with observable, traceable criteria. The critical risk is building voice features without streaming infrastructure — sequential STT→LLM→TTS pipelines create latency that breaks conversational flow and drives user abandonment. Bias prevention and human-in-the-loop checkpoints are non-negotiable design requirements, not features to add later.

Phase structure should follow: (1) Foundation (interview state, history, scoring rubrics), (2) Voice Infrastructure (WebSocket, STT integration), (3) Voice AI (real-time conversation), (4) Supporting Features (analytics, notifications).

## Key Findings

### Recommended Stack

*Note: STACK.md was not available during synthesis. Stack recommendations derived from ARCHITECTURE.md and existing project patterns.*

**Core technologies (inferred from architecture research):**
- **FastAPI** — Backend API framework — async support, WebSocket handling, pydantic validation
- **SQLite → PostgreSQL** — Database — SQLite for MVP (handles 100-1000 users), PostgreSQL for scale
- **Deepgram/Whisper** — Speech-to-Text — streaming VAD for voice interviews
- **GPT-4o-mini** — LLM processing — conversation and evaluation (swappable via abstraction layer)
- **OpenAI TTS / ElevenLabs** — Text-to-Speech — optional, for voice responses
- **React** — Frontend — existing, ensure mobile responsiveness

**Requires validation:** Confirm these choices against actual project dependencies and update STACK.md.

### Expected Features

*See [FEATURES.md](./FEATURES.md) for full analysis.*

**Must have (table stakes):**
- Role-specific question generation — generate questions based on job title/description
- Answer evaluation with feedback — core value proposition, differentiates on feedback quality
- Resume analysis — identifies gaps between candidate profile and role requirements
- Code evaluation — technical candidates need coding challenge practice with explanations
- Interview history tracking — users need to see improvement over time
- Progress analytics dashboard — visual feedback on strengths/weaknesses
- Speech-to-text for voice interviews — realistic practice requires speaking, not just typing
- Multi-round interview flows — real interviews have multiple stages
- Interview scoring rubrics — measurable feedback on structured criteria
- User authentication — personalization and history tracking require accounts

**Should have (competitive differentiation):**
- Real-time voice conversation with AI — simulates live interview with natural back-and-forth
- Adaptive follow-up questions — probes deeper when answer is weak (like real interviewer)
- Real-time delivery feedback — shows pacing, filler words, confidence while speaking
- Per-question scores during interview — immediate reinforcement, not just end summary
- STAR method evaluation — behavioral interview standard evaluation

**Defer (v2+):**
- Video recording + playback — body language review, privacy concerns, high complexity
- Multi-language support — launch English-only, expand after PMF
- Payment processing — billing complexity before validating PMF
- ATS integration — enterprise market, different buyers, longer sales cycles
- Live interviews with real recruiters — privacy concerns, moderation costs
- AI avatars — high dev cost, uncanny valley risk

### Architecture Approach

*See [ARCHITECTURE.md](./ARCHITECTURE.md) for full diagrams and specifications.*

AI interview systems require a multi-layered architecture separating real-time voice processing from business logic. The core challenge is orchestrating three AI stages (STT, LLM, TTS) while maintaining interview state across multiple rounds. The recommended architecture uses WebSocket connections for real-time audio streaming with a modular service layer that keeps AI providers swappable.

**Major components:**
1. **API Layer** — HTTP request handling, WebSocket connection management, request validation
2. **Service Layer** — Business logic orchestration: InterviewSession, Evaluation, ResumeAnalysis, CodeReview, QuestionGenerator, Notification
3. **Interview State Manager** — Maintains session state across rounds: current question, round, elapsed time, answer history, partial transcripts
4. **Real-Time Voice Pipeline** — Streaming audio: WebSocket Gateway → STT (Deepgram/Whisper) → LLM (GPT-4o) → TTS → AI Audio
5. **Evaluation Engine** — Rubric-based scoring, multi-dimensional feedback, score aggregation

### Critical Pitfalls

*See [PITFALLS.md](./PITFALLS.md) for full analysis.*

1. **Voice Latency > 2 Seconds** — Sequential STT→LLM→TTS pipelines break conversational flow. Users abandon voice interviews. Prevention: Use streaming architecture from day one; target <1.5s end-to-end.

2. **Black-Box Scoring** — AI produces scores that cannot be explained to candidates, regulators, or courts. Prevention: Design rubrics with observable criteria, anchor examples, and full traceability before building AI evaluation.

3. **AI Bias Reproducing Discrimination** — Models inherit training data biases. Candidates with non-traditional backgrounds, accent variations, or career gaps receive systematically lower scores. Prevention: Test historical data for adverse impact, include calibration examples, regular bias audits, anonymization.

4. **Over-Automation Removing Human Judgment** — AI appears to make final hiring decisions. Prevention: Frame scores as "insights" not "decisions," always include human review checkpoint, provide qualitative feedback alongside scores.

5. **Integration Complexity Underestimated** — Voice AI treated as standalone feature rather than architectural change. Prevention: Map data flow before building, start text-only and add voice incrementally, budget 2-3x time for integration.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Foundation & Core Features
**Rationale:** Everything depends on interview state and session management. Build these first to enable all downstream features.
**Delivers:** Interview State Manager, multi-round session tracking, history persistence, scoring rubrics design, analytics data model
**Addresses:** Interview History, Scoring Rubrics, Progress Analytics (from FEATURES.md)
**Avoids:** Pitfall #2 (black-box scoring) — design rubrics before AI implementation
**Research flag:** LOW — well-documented patterns, no additional research needed

### Phase 2: Voice Infrastructure
**Rationale:** Voice is the most complex new piece. Build transport layer before integrating AI.
**Delivers:** WebSocket Gateway, STT Integration (Deepgram streaming), recording consent flow, VAD with tuned thresholds
**Addresses:** Speech-to-Text for voice mode (from FEATURES.md)
**Avoids:** Pitfall #1 (latency), Pitfall #6 (VAD interrupts), Pitfall #9 (consent handling)
**Research flag:** MEDIUM — WebSocket patterns well-documented; VAD tuning needs practical testing

### Phase 3: Voice AI Integration
**Rationale:** Depends on state manager and WebSocket working correctly. This is the core differentiator.
**Delivers:** Real-time voice interview with AI, STT→LLM→TTS streaming pipeline, per-question scoring, adaptive follow-ups
**Addresses:** Real-time Voice Conversation, Adaptive Follow-ups, Per-question Scores (from FEATURES.md)
**Avoids:** Pitfall #1 (streaming architecture), Pitfall #4 (human checkpoints in workflow)
**Research flag:** MEDIUM — architecture patterns documented; latency optimization needs profiling

### Phase 4: Supporting Features
**Rationale:** Depends on all other components being stable. Analytics and notifications enhance existing features.
**Delivers:** Progress dashboard, improvement tracking, email reminders, STAR method evaluation
**Addresses:** STAR Method Evaluation, Email Reminders (from FEATURES.md)
**Avoids:** Pitfall #7 (vanity metrics — define decisions before metrics)
**Research flag:** LOW — standard features, established patterns

### Phase Ordering Rationale

- **Foundation first:** Interview state is the backbone — cannot track multi-round progress without it. All other phases depend on this.
- **Voice infrastructure before AI:** Build the transport layer (WebSocket, STT) before integrating LLM processing. Latency issues are architectural and cannot be patched later.
- **Supporting features last:** Analytics and notifications are enhancements, not core functionality. They depend on data from all other components.
- **Bias prevention throughout:** Not a phase — embedded in rubric design (Phase 1) and evaluation methodology (Phase 3).

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Voice Infrastructure):** VAD threshold tuning for interview context — requires practical testing with diverse speech patterns
- **Phase 3 (Voice AI):** Latency optimization profiling — architecture documented but performance needs validation

Phases with standard patterns (skip research-phase):
- **Phase 1 (Foundation):** State management, API design, database schema — well-documented FastAPI patterns
- **Phase 4 (Supporting Features):** Email notifications, analytics dashboards — standard implementations

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | LOW-MEDIUM | STACK.md missing; technologies inferred from ARCHITECTURE.md and existing project patterns |
| Features | HIGH | Based on 11 high-quality sources including enterprise platforms, user discussions, and industry guides |
| Architecture | HIGH | Based on production implementations (Evaluet, Interview Live), documented voice AI patterns |
| Pitfalls | HIGH | Based on authoritative sources including peer-reviewed research (UW AI Bias study), enterprise platforms, and developer case studies |

**Overall confidence:** MEDIUM

Confidence is MEDIUM primarily due to missing STACK.md. FEATURES, ARCHITECTURE, and PITFALLS are well-researched with high-quality sources.

### Gaps to Address

- **Missing STACK.md:** No dedicated stack research file was created. Stack recommendations are inferred from architecture documentation and existing project patterns. **Action:** Create STACK.md before roadmap finalization, validating against actual project dependencies.
- **Existing feature verification:** FEATURES.md indicates several features "already exist" (question generation, evaluation, resume analysis, code evaluation, auth). **Action:** Verify these are production-ready and not prototypes before treating them as complete.
- **Voice AI provider costs:** Architecture recommends Deepgram and OpenAI/GPT-4o, but cost analysis for scale is not documented. **Action:** Research pricing tiers and cost implications for concurrent users during Phase 2 planning.
- **User authentication details:** Current auth implementation not documented. **Action:** Verify auth covers all features (history tracking per user, session management).

## Sources

### Primary (HIGH confidence)
- [47Billion - Real-Time Voice AI for Mock Interviews](https://47billion.com/blog/building-real-time-voice-ai-for-mock-interviews-architecture-challenges-and-lessons-learned/) — Production architecture patterns, VAD, latency benchmarks
- [Sopact - Application Scoring Rubric](https://www.sopact.com/use-case/application-scoring-rubric) — Rubric design methodology
- [University of Washington - AI Bias Study](https://www.washington.edu/news/2024/10/31/ai-bias-resume-screening-race-gender/) — Peer-reviewed bias research

### Secondary (MEDIUM confidence)
- [Fajarix - Build Low Latency Voice Agent](https://fajarix.com/blog/build-low-latency-voice-agent-a-production-architecture-guide) — Voice agent architecture
- [DEV Community - FastAPI Project Structure](https://dev.to/1amkaizen/how-to-structure-a-fastapi-project-the-right-way-4ho4) — FastAPI patterns
- [Karat - Human + AI Technical Interview Rubrics](https://karat.com/resource/human-ai-technical-interview-rubrics/) — Enterprise rubric examples
- [Vadim's Blog - LLM as Judge](https://vadim.blog/llm-as-judge) — LLM evaluation biases
- [Humanly.io, Interviewer.AI, Sapia.ai](https://humanly.io, https://interviewer.ai, https://sapia.ai) — Platform feature landscape
- [Final Round AI, Interview Sidekick](https://finalroundai.com, https://interviewsidekick.com) — Consumer tool differentiation

### Tertiary (LOW confidence)
- [Metaview - Recruiting Dashboard](https://content.metaview.ai/recruiting-dashboard/) — Analytics best practices (general guidance)
- [Vorya Plenrox - Video Interview Challenges](https://xannytech.net/2024/09/25/common-challenges-in-video-interviewing-and-how-to-overcome-them/) — Accessibility considerations

---

*Research completed: 2026-03-26*
*Ready for roadmap: yes (with gap — STACK.md needs creation)*
