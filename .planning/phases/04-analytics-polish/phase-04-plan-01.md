---
phase: 4
plan: 1
name: "analytics-polish"
type: "feature"
autonomous: false
wave: 1
depends_on: ["phase-03-plan-01"]

# Context
@project_context: PROJECT.md
@stack: research/STACK.md

# Requirements
requirements:
  - ANALYTICS-01
  - ANALYTICS-02

# Objectives
objective: |
  Add comprehensive analytics dashboard with voice interview performance metrics,
  mobile-responsive UI improvements, and performance optimizations. Users can
  track their improvement over time across all interview types.

# Success Criteria
success_criteria:
  - Progress dashboard shows comprehensive metrics including voice interview performance
  - Improvement tracking compares performance across all interview types
  - UI is mobile-responsive and accessible
  - Application loads within 3 seconds on standard connections

---

## Context

### What We're Building
Phase 4 completes the application with:
1. **Analytics Dashboard:** Comprehensive metrics with voice interview data
2. **Progress Tracking:** Improvement over time across interview types
3. **Mobile Responsive:** Works well on mobile devices
4. **Performance:** Fast loading and smooth interactions

### Analytics to Track
From STACK.md research:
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
- Filler word frequency

---

## Tasks

### Task 1: Analytics Database Schema Extension
**Type:** auto
**Files:** `backend/database.py`, `backend/schemas.py`

**Implementation:**
1. Add voice interview tables:
   - `voice_sessions` - Voice interview session metadata
   - `voice_transcripts` - Individual transcript segments
   - `voice_scores` - Per-answer scores with dimensions

2. Add analytics tables:
   - `performance_trends` - Aggregated trend data
   - `improvement_areas` - Identified weak areas

### Task 2: Analytics API Endpoints
**Type:** auto
**Files:** `backend/main.py`, `backend/analytics.py`

**Implementation:**
1. Create `backend/analytics.py`:
   - Score aggregation functions
   - Trend calculation
   - Performance comparison
   - Improvement suggestions

2. Add endpoints:
   - `GET /analytics/{user_id}/overview`
   - `GET /analytics/{user_id}/trends`
   - `GET /analytics/{user_id}/voice-performance`
   - `GET /analytics/{user_id}/improvements`

### Task 3: Dashboard Component
**Type:** auto
**Files:** `frontend/src/page/Dashboard.jsx`, `frontend/src/components/PerformanceChart.jsx`

**Implementation:**
1. Update Dashboard with:
   - Overall performance summary
   - Recent interview history
   - Score trend chart
   - Improvement suggestions
   - Voice performance section

2. Create PerformanceChart component:
   - Line chart for score trends
   - Bar chart for dimension comparison
   - Radar chart for profile visualization

### Task 4: Mobile Responsive Improvements
**Type:** auto
**Files:** `frontend/src/index.css`, various components

**Implementation:**
1. Update CSS for:
   - Breakpoints for mobile/tablet
   - Responsive grid layouts
   - Touch-friendly buttons
   - Readable typography on small screens

2. Update components:
   - MockInterview page
   - Dashboard page
   - Navigation

### Task 5: Performance Optimization
**Type:** auto
**Files:** `frontend/vite.config.js`, `backend/main.py`

**Implementation:**
1. Frontend:
   - Code splitting
   - Lazy loading
   - Image optimization
   - Bundle analysis

2. Backend:
   - Response compression
   - Database query optimization
   - Caching where appropriate

### Task 6: Accessibility Improvements
**Type:** auto
**Files:** Various components

**Implementation:**
1. Add ARIA labels
2. Keyboard navigation
3. Screen reader support
4. Focus management
5. Color contrast compliance

### Task 7: Dashboard Verification
**Type:** checkpoint:human-verify
**Verification:**
1. Start backend: `cd backend && uvicorn main:app --reload`
2. Start frontend: `cd frontend && pnpm dev`
3. Complete a voice interview
4. Verify:
   - Dashboard shows interview history
   - Score trends chart renders
   - Mobile view works
   - Page loads under 3 seconds

---

## Technical Notes

### Database Schema

```sql
-- Voice session tracking
CREATE TABLE voice_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    interview_session_id TEXT,
    role TEXT,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    total_duration_seconds INTEGER,
    transcript_word_count INTEGER,
    average_latency_ms REAL
);

-- Per-answer voice scores
CREATE TABLE voice_scores (
    id TEXT PRIMARY KEY,
    voice_session_id TEXT,
    question_id TEXT,
    content_score REAL,
    communication_score REAL,
    technical_score REAL,
    confidence_score REAL,
    weighted_score REAL,
    created_at TIMESTAMP,
    FOREIGN KEY (voice_session_id) REFERENCES voice_sessions(id)
);
```

### API Response Format

```json
{
  "overview": {
    "total_interviews": 10,
    "voice_interviews": 5,
    "average_score": 7.2,
    "strongest_dimension": "Technical",
    "weakest_dimension": "Confidence"
  },
  "trends": {
    "weekly": [...],
    "monthly": [...]
  },
  "improvements": [
    {
      "area": "Confidence",
      "suggestion": "Practice pausing between thoughts"
    }
  ]
}
```

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `backend/analytics.py` | Create | Analytics calculation functions |
| `backend/database.py` | Modify | Add voice/analytics tables |
| `backend/schemas.py` | Modify | Add analytics schemas |
| `backend/main.py` | Modify | Add analytics endpoints |
| `frontend/src/components/PerformanceChart.jsx` | Create | Chart components |
| `frontend/src/page/Dashboard.jsx` | Modify | Add analytics dashboard |
| `frontend/src/index.css` | Modify | Mobile responsive styles |
| Various components | Modify | Accessibility improvements |

---

## Key Decisions Made

1. **Separate voice tables:** Keeps voice data organized and queryable
2. **Trend aggregation:** Pre-compute for fast dashboard loading
3. **Mobile-first CSS:** Ensures good mobile experience
4. **Bundle splitting:** Separate voice-related code for faster initial load
