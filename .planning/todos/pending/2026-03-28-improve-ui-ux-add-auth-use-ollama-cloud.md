---
created: 2026-03-28T09:20:59.783Z
title: "Improve UI/UX, add auth, use Ollama Cloud"
area: general
files:
  - "frontend/src:all pages"
  - "frontend/src/index.css:entire file"
  - "backend/main.py:REST and WebSocket endpoints"
  - "backend/database.py:SQLite schema"
  - "backend/auth.py:existing auth"
---

## Problem

The current UI is very basic and lacks proper design polish. The application needs:
1. **UI/UX**: Current UI is "very lacking in look" - needs proper modern design
2. **Authentication**: Need full register/login functionality - currently basic auth exists
3. **Database**: Need proper storage with user data relationships
4. **API Cost**: OpenAI API is not free - need to switch to Ollama Cloud (free alternative)
5. **Package Manager**: User prefers using `uv` instead of `pip`, and `pyproject.toml` instead of `requirements.txt`

## Solution

### 1. UI/UX Overhaul
- Add modern component library (Tailwind CSS, shadcn/ui, or similar)
- Create consistent design system with tokens
- Improve layout and visual hierarchy
- Add animations and transitions
- Mobile-first responsive improvements

### 2. Full Authentication System
- Complete register page with form validation
- Complete login page with error handling
- Session management (JWT tokens)
- User profile management
- Password reset flow (optional)

### 3. Database Improvements
- Proper user table with relationships
- Foreign keys for sessions, interviews, voice data
- Indexes for query optimization
- Data migrations strategy

### 4. Replace OpenAI with Ollama Cloud
- Ollama Cloud offers free API access
- Compatible API format with OpenAI
- Switch from `openai` package to `ollama` or direct API calls
- Update prompts to work with Ollama models

### 5. Use uv + pyproject.toml
- Convert `requirements.txt` to `pyproject.toml`
- Use `uv pip install` instead of `pip install`
- Update documentation and scripts

### Implementation Steps
1. Set up uv and pyproject.toml in backend
2. Add Ollama Cloud integration (free tier)
3. Build complete register/login UI
4. Implement JWT authentication
5. Update database schema with proper user relationships
6. Overhaul frontend UI with modern design
7. Test all flows end-to-end
