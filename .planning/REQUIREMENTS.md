# Requirements: AI Interview System

**Defined:** 2026-03-26
**Core Value:** Help job candidates improve their interview performance through AI-powered practice and feedback.

## v1 Requirements

### History & Progress

- [x] **HIST-01**: User can view interview history (past sessions with dates, roles, scores)
- [x] **HIST-02**: User can replay recorded interview sessions
- [x] **HIST-03**: User can see improvement metrics over time (score trends)
- [x] **PROG-01**: User can view personalized progress dashboard

### Scoring

- [x] **SCOR-01**: Interview answers receive rubric-based scores with specific dimensions
- [x] **SCOR-02**: Scoring dimensions: Content (30%), Communication (25%), Technical Depth (25%), Confidence (20%)
- [x] **SCOR-03**: User receives actionable feedback for each scoring dimension
- [x] **SCOR-04**: Scoring is traceable to specific transcript/answer segments

### Voice Interviews

- [ ] **VOIC-01**: User can conduct voice-based mock interviews (real-time speech)
- [ ] **VOIC-02**: Real-time speech-to-text transcription during interview
- [ ] **VOIC-03**: User consent required before recording voice sessions
- [ ] **VOIC-04**: Audio streaming with sub-2s latency for natural conversation feel

### Multi-Round Flows

- [x] **FLOW-01**: Interviews support multiple question rounds (not just single Q&A)
- [x] **FLOW-02**: Interview state persists across page refreshes
- [x] **FLOW-03**: User can end interview early and see partial scoring

### Resume Analysis

- [x] **RESM-01**: User can upload resume text for analysis
- [x] **RESM-02**: System provides actionable improvement suggestions
- [x] **RESM-03**: Analysis identifies missing keywords for target roles

## v2 Requirements

### Video Interviews

- **VID-01**: User can enable video during mock interviews
- **VID-02**: Interview sessions are recordable for review

### Notifications

- **NOTF-01**: User receives email reminders for scheduled practice sessions
- **NOTF-02**: User receives email summary after completing interviews

### Advanced Analytics

- **ANLY-01**: Compare performance against industry benchmarks
- **ANLY-02**: Identify weak areas with personalized practice recommendations

### Adaptive Questions

- **ADPT-01**: Questions adapt based on user's previous answers
- **ADPT-02**: Difficulty adjusts based on performance

## Out of Scope

| Feature | Reason |
|---------|--------|
| Live interviews with real recruiters | Privacy, security, scheduling complexity |
| ATS integration | Too enterprise-focused for candidate-facing MVP |
| Facial expression analysis | Legal/ethical concerns, bias issues, privacy regulations |
| Payment processing | Adding billing complexity before validating product-market fit |
| Mobile native app | Web-first approach, mobile later |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| HIST-01 | Phase 1 | Complete |
| HIST-02 | Phase 1 | Complete |
| HIST-03 | Phase 1 | Complete |
| PROG-01 | Phase 1 | Complete |
| SCOR-01 | Phase 1 | Complete |
| SCOR-02 | Phase 1 | Complete |
| SCOR-03 | Phase 1 | Complete |
| SCOR-04 | Phase 1 | Complete |
| FLOW-01 | Phase 1 | Complete |
| FLOW-02 | Phase 1 | Complete |
| FLOW-03 | Phase 1 | Complete |
| RESM-01 | Phase 1 | Complete |
| RESM-02 | Phase 1 | Complete |
| RESM-03 | Phase 1 | Complete |
| VOIC-01 | Phase 2 | Pending |
| VOIC-02 | Phase 2 | Pending |
| VOIC-03 | Phase 2 | Pending |
| VOIC-04 | Phase 2 | Pending |
| (Voice AI enhancements) | Phase 3 | Pending |
| (Analytics polish) | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 19 total
- Mapped to phases: 19
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-26*
*Last updated: 2026-03-26 after research synthesis*
