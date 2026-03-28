---
phase: 5
plan: 1
name: "uv-pyproject-ollama"
type: "infrastructure"
autonomous: false
wave: 1
depends_on: []

# Context
@project_context: PROJECT.md
@stack: research/STACK.md

# Requirements
requirements: []

# Objectives
objective: |
  Set up proper tooling by converting requirements.txt to pyproject.toml using uv,
  and replace OpenAI with Ollama Cloud for free AI capabilities.

# Success Criteria
success_criteria:
  - Backend uses pyproject.toml with uv instead of pip
  - OpenAI replaced with Ollama Cloud API (free)
  - All existing functionality works with new AI provider
  - Documentation updated

---

## Context

### What We're Building
Phase 5.1 sets up the foundation for the improvements:
1. **uv + pyproject.toml**: Modern Python package management
2. **Ollama Cloud**: Free alternative to OpenAI API

### Why Ollama Cloud?
- **FREE**: No API costs
- **Compatible**: Similar API format to OpenAI
- **Models**: Llama 3.2, Qwen 2.5, Mistral available
- **Easy switch**: Minimal code changes needed

### Architecture
```python
# Old (OpenAI - paid)
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# New (Ollama Cloud - free)
client = OpenAI(
    api_key="ollama",  # Not needed
    base_url="https://api.ollama.cloud/v1"
)
```

---

## Tasks

### Task 1: Set up uv and pyproject.toml
**Type:** auto
**Files:** `backend/pyproject.toml`, `backend/requirements.txt`, `backend/uv.lock`

**Implementation:**
1. Create `pyproject.toml` with dependencies
2. Initialize uv project
3. Verify installation works

### Task 2: Replace OpenAI with Ollama Cloud
**Type:** auto
**Files:** `backend/*.py` (all files using OpenAI)

**Implementation:**
1. Update all OpenAI imports to use Ollama Cloud endpoint
2. Test all AI features work
3. Verify response quality

### Task 3: Update Documentation
**Type:** auto
**Files:** `README.md`, `.env.example`

**Implementation:**
1. Update environment variable docs
2. Add Ollama Cloud setup instructions
3. Update uv usage instructions

### Task 4: Verify All Features Work
**Type:** checkpoint:human-verify
**Verification:**
1. Run `cd backend && uv sync`
2. Run `uvicorn main:app --reload`
3. Test interview flow
4. Test voice interview
5. Verify AI responses are working

---

## Technical Notes

### Ollama Cloud API

**Endpoint:** `https://api.ollama.cloud/v1`

**Authentication:** API key from Ollama Cloud dashboard (free tier available)

**Models:**
| Model | Best For |
|-------|----------|
| llama3.2 | General conversation |
| qwen2.5 | Code/technical |
| mistral | Balanced performance |

### pyproject.toml Structure

```toml
[project]
name = "ai-interview-backend"
version = "0.1.0"
requires-python = ">=3.7"
dependencies = [
    "fastapi",
    "uvicorn",
    "websockets",
    # ... other deps
]

[project.optional-dependencies]
dev = [
    "pytest",
    "ruff",
]

[tool.uv]
dev-dependencies = []
```

### Environment Variables

```
# Old
OPENAI_API_KEY=sk-...

# New
OLLAMA_API_KEY=your_ollama_key  # Free from cloud.ollama.ai
```

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `backend/pyproject.toml` | Create | uv project configuration |
| `backend/main.py` | Modify | Update OpenAI to Ollama Cloud |
| `backend/scoring.py` | Modify | Update OpenAI to Ollama Cloud |
| `backend/interview_flow.py` | Modify | Update OpenAI to Ollama Cloud |
| `backend/conversation_manager.py` | Modify | Update OpenAI to Ollama Cloud |
| `backend/question_gen.py` | Modify | Update OpenAI to Ollama Cloud |
| `backend/requirements.txt` | Delete | Replaced by pyproject.toml |
| `README.md` | Modify | Update setup instructions |

---

## Key Decisions Made

1. **Ollama Cloud over self-hosted**: No infrastructure to manage
2. **Keep OpenAI package**: Compatible with Ollama Cloud endpoint
3. **Minimal code changes**: Single import/config change
4. **Free tier first**: No credit card needed to start
