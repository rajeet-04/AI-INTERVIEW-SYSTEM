# Roadmap: AI Interview System

**Created:** 2026-03-26
**Granularity:** Standard
**Coverage:** 19/19 v1 requirements mapped

---

## Phases

- [x] **Phase 1: Foundation & Core Features** - Interview state management, history tracking, scoring rubrics, resume analysis
- [ ] **Phase 2: Voice Infrastructure** - WebSocket gateway, speech-to-text integration, consent handling
- [ ] **Phase 3: Voice AI Integration** - Real-time voice conversation with AI interviewer
- [ ] **Phase 4: Analytics & Polish** - Progress dashboard, improvement metrics, UI responsiveness

---

## Phase Details

### Phase 1: Foundation & Core Features

**Goal:** Users can conduct multi-round interviews with detailed scoring and track their history

**Depends on:** Nothing (first phase)

**Requirements:** HIST-01, HIST-02, HIST-03, PROG-01, SCOR-01, SCOR-02, SCOR-03, SCOR-04, FLOW-01, FLOW-02, FLOW-03, RESM-01, RESM-02, RESM-03

**Success Criteria** (what must be TRUE):
1. User can view interview history showing past sessions with dates, roles, and scores
2. User can replay recorded interview sessions
3. User can see improvement metrics over time (score trends displayed in charts)
4. User can view a personalized progress dashboard consolidating all metrics
5. Interview answers receive rubric-based scores across 4 dimensions: Content (30%), Communication (25%), Technical Depth (25%), Confidence (20%)
6. User receives actionable feedback for each scoring dimension after completing an interview
7. Scoring is traceable to specific transcript/answer segments (clickable scores reveal source)
8. Interviews support multiple question rounds with proper sequencing
9. Interview state persists across page refreshes
10. User can end interview early and receive partial scoring
11. User can upload resume text for AI analysis
12. System provides actionable improvement suggestions based on resume analysis
13. Resume analysis identifies missing keywords for target roles

**Plans:** 5 plans

**Plan list:**
- [x] `01-PLAN.md` — Database schema & Pydantic models for interview sessions
- [x] `02-PLAN.md` — Rubric-based scoring engine with 4-dimension evaluation
- [x] `03-PLAN.md` — Multi-round interview flow with state management
- [x] `04-PLAN.md` — History & progress dashboard with real data
- [x] `05-PLAN.md` — Resume enhancement with keyword matching

**UI hint:** yes

---

### Phase 2: Voice Infrastructure

**Goal:** Users can conduct voice-based interviews with real-time speech transcription

**Depends on:** Phase 1

**Requirements:** VOIC-01, VOIC-02, VOIC-03, VOIC-04

**Success Criteria** (what must be TRUE):
1. User can initiate voice-based mock interviews from the interview page
2. Real-time speech-to-text transcription appears during the interview
3. User consent dialog appears before any voice recording begins
4. Audio streaming maintains sub-2 second latency for natural conversation

**Plans:** TBD

---

### Phase 3: Voice AI Integration

**Goal:** Users can have real-time conversational interviews with AI

**Depends on:** Phase 2

**Requirements:** (Builds on Phase 2 infrastructure)

**Success Criteria** (what must be TRUE):
1. User can have back-and-forth voice conversation with AI interviewer
2. AI responds naturally with appropriate follow-up questions
3. Per-question scoring is displayed during the interview
4. Interview flows adapt based on user's answers

**Plans:** TBD

---

### Phase 4: Analytics & Polish

**Goal:** Users have a polished experience with comprehensive progress tracking

**Depends on:** Phase 1 (analytics), Phase 3 (voice data)

**Requirements:** (Enhancements to existing features)

**Success Criteria** (what must be TRUE):
1. Progress dashboard shows comprehensive metrics including voice interview performance
2. Improvement tracking compares performance across all interview types (text and voice)
3. UI is mobile-responsive and accessible
4. Application loads within 3 seconds on standard connections

**Plans:** TBD

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Core Features | 5/5 | Complete | 2026-03-26 |
| 2. Voice Infrastructure | 0/4 | Not started | - |
| 3. Voice AI Integration | 0/4 | Not started | - |
| 4. Analytics & Polish | 0/4 | Not started | - |

---

## Coverage Map

| Requirement | Phase |
|-------------|-------|
| HIST-01 | Phase 1 |
| HIST-02 | Phase 1 |
| HIST-03 | Phase 1 |
| PROG-01 | Phase 1 |
| SCOR-01 | Phase 1 |
| SCOR-02 | Phase 1 |
| SCOR-03 | Phase 1 |
| SCOR-04 | Phase 1 |
| VOIC-01 | Phase 2 |
| VOIC-02 | Phase 2 |
| VOIC-03 | Phase 2 |
| VOIC-04 | Phase 2 |
| FLOW-01 | Phase 1 |
| FLOW-02 | Phase 1 |
| FLOW-03 | Phase 1 |
| RESM-01 | Phase 1 |
| RESM-02 | Phase 1 |
| RESM-03 | Phase 1 |
| (Phase 3 enhancements) | Phase 3 |
| (Phase 4 enhancements) | Phase 4 |

**Total:** 19/19 requirements mapped ✓

### Phase 5: UI/UX overhaul, complete auth with register/login, replace OpenAI with Ollama Cloud, uv + pyproject.toml

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** Phase 4
**Plans:** 0 plans

Plans:
- [ ] TBD (run /gsd:plan-phase 5 to break down)

---

*Last updated: 2026-03-26*
