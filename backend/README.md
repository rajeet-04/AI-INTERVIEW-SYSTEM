# Backend Documentation

## AI Provider: Ollama Cloud

This project uses **Ollama Cloud** as the AI provider (free alternative to OpenAI).

### Setup

1. Get your API key from [Ollama Cloud](https://cloud.ollama.com/)
2. Add to `.env`:
   ```
   OLLAMA_API_KEY=your_api_key_here
   ```

### Available Models

| Task | Model | Description |
|------|-------|-------------|
| General | `llama3.2` | General purpose Q&A |
| Code | `qwen2.5-coder:7b` | Coding assistance |
| Balanced | `mistral` | Balanced performance |

### Project Structure

- `ai_client.py` - Ollama Cloud client wrapper
- `scoring.py` - Interview answer evaluation
- `question_gen.py` - Generate interview questions
- `resume_ai.py` - Resume analysis
- `conversation_manager.py` - AI conversation handling
- `coding.py` - Code evaluation

## Running the Backend

```bash
cd backend
uv sync
uv run uvicorn main:app --reload
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `OLLAMA_API_KEY` | Ollama Cloud API key |
| `DATABASE_URL` | SQLite database path |
