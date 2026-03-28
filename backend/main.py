from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import json
import asyncio
import os
from dotenv import load_dotenv

load_dotenv()

# Import existing modules
from prompts import interview_prompt
from resume_ai import analyze_resume, get_role_suggestions
from coding import evaluate_code
from question_gen import generate_questions
from auth import router as auth_router

# Import new Phase 1 modules
from interview_flow import interview_service
from schemas import InterviewSessionCreate, AnswerSubmission

# Import Phase 2 voice modules
from voice_session import voice_session_manager

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)


# --- Existing endpoints (unchanged) ---
class Answer(BaseModel):
    answer: str


class Resume(BaseModel):
    text: str


class Code(BaseModel):
    code: str


@app.post("/evaluate")
async def evaluate(data: Answer):
    try:
        prompt = interview_prompt(data.answer)
        result = evaluate_interview(prompt)
        return {"result": result}
    except Exception as e:
        return {"error": str(e), "result": "Failed to evaluate interview"}


@app.post("/resume")
async def resume_check(data: Resume):
    try:
        result = analyze_resume(data.text)
        return {"analysis": result}
    except Exception as e:
        return {"error": str(e), "analysis": "Failed to analyze resume"}


# --- NEW: Enhanced Resume Analysis Endpoints ---


class ResumeAnalysisRequest(BaseModel):
    text: str
    target_role: Optional[str] = None


class ResumeAnalysisResponse(BaseModel):
    overall_score: int
    sections: dict
    detected_skills: List[str]
    missing_keywords: dict
    improvement_suggestions: List[str]
    ats_optimization: dict


@app.post("/resume/analyze")
async def analyze_resume_endpoint(data: ResumeAnalysisRequest):
    """Enhanced resume analysis with role-specific keyword matching."""
    try:
        result = analyze_resume(data.text, data.target_role)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/resume/roles")
async def get_roles(q: str = ""):
    """Get role suggestions for autocomplete."""
    suggestions = get_role_suggestions(q)
    return {"roles": suggestions}


@app.post("/code")
async def code_review(data: Code):
    try:
        result = evaluate_code(data.code)
        return {"result": result}
    except Exception as e:
        return {"error": str(e), "result": "Failed to evaluate code"}


@app.get("/questions/{role}")
def questions(role: str):
    try:
        q = generate_questions(role)
        return {"questions": q}
    except Exception as e:
        return {"error": str(e), "questions": "Failed to generate questions"}


# --- NEW: Interview Session Endpoints ---


@app.post("/interviews")
async def create_interview(data: InterviewSessionCreate):
    """Create a new interview session."""
    try:
        session = interview_service.create_session(
            user_id=data.user_id, role=data.role, total_rounds=data.total_rounds
        )
        return {"session": session.model_dump()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/interviews/{session_id}/start")
async def start_interview(session_id: str):
    """Start an interview session and generate questions."""
    try:
        session = interview_service.start_session(session_id)
        return {"session": session.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/interviews/{session_id}/question")
async def get_current_question(session_id: str):
    """Get the current question for the active interview."""
    try:
        question = interview_service.get_next_question(session_id)
        if not question:
            raise HTTPException(status_code=404, detail="No more questions")
        return {"question": question.model_dump()}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/interviews/{session_id}/answer")
async def submit_answer(session_id: str, data: AnswerSubmission):
    """Submit an answer for the current question."""
    try:
        answer = interview_service.submit_answer(
            session_id=session_id,
            question_id=data.question_id,
            answer_text=data.answer_text,
        )

        # Auto-evaluate the answer
        session_data = interview_service.get_session_state(session_id)
        evaluation = interview_service.evaluate_answer(
            session_id=session_id, answer_id=answer.id, role=session_data.role
        )

        return {"answer": answer.model_dump(), "evaluation": evaluation.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/interviews/{session_id}/next")
async def next_round(session_id: str):
    """Advance to next round or complete if finished."""
    try:
        session = interview_service.advance_round(session_id)
        return {"session": session.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/interviews/{session_id}/complete")
async def complete_interview(session_id: str):
    """Complete the interview and get final evaluation."""
    try:
        result = interview_service.complete_session(session_id)
        return {
            "session": result["session"].model_dump(),
            "final_evaluation": result["final_evaluation"],
            "total_rounds_completed": result["total_rounds_completed"],
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/interviews/{session_id}/abandon")
async def abandon_interview(session_id: str):
    """Abandon the interview early with partial scoring."""
    try:
        result = interview_service.abandon_session(session_id)
        return {
            "session": result["session"].model_dump(),
            "partial_evaluation": result["partial_evaluation"],
            "rounds_completed": result["rounds_completed"],
            "warning": result["warning"],
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/interviews/{session_id}")
async def get_interview_state(session_id: str):
    """Get full interview state for persistence across page refreshes."""
    try:
        state = interview_service.get_session_state(session_id)
        return {"state": state.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/interviews/history/{user_id}")
async def get_interview_history(user_id: str):
    """Get interview history for a user (HIST-01, HIST-02)."""
    from database import get_interview_history

    try:
        history = get_interview_history(user_id)
        return {"history": history}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def evaluate_interview(prompt):
    """Evaluate interview answer using OpenAI"""
    from openai import OpenAI

    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    response = client.chat.completions.create(
        model="gpt-4o-mini", messages=[{"role": "user", "content": prompt}]
    )
    return response.choices[0].message.content


# --- NEW: Voice Streaming WebSocket Endpoint ---


class VoiceConnectRequest(BaseModel):
    """Request to connect to voice stream."""

    interview_session_id: Optional[str] = None
    user_id: str = "anonymous"


@app.post("/voice/connect")
async def voice_connect(data: VoiceConnectRequest):
    """
    Create a new voice session and return the session ID.
    Use the returned session_id to connect to the WebSocket.
    """
    import uuid

    session_id = str(uuid.uuid4())

    await voice_session_manager.create_session(
        session_id=session_id,
        interview_session_id=data.interview_session_id,
        user_id=data.user_id,
    )

    return {"session_id": session_id}


@app.websocket("/ws/voice/{session_id}")
async def voice_websocket(websocket: WebSocket, session_id: str):
    """
    WebSocket endpoint for real-time voice streaming.

    Protocol:
    - Client sends: {"type": "audio", "data": "<base64 PCM>"}
    - Client sends: {"type": "start"} - to initiate Deepgram connection
    - Client sends: {"type": "stop"} - to end session
    - Server sends: {"type": "transcript", "text": "...", "is_final": true/false}
    - Server sends: {"type": "status", "state": "ready", ...}
    - Server sends: {"type": "error", "message": "..."}
    """
    await websocket.accept()

    session = voice_session_manager.get_session(session_id)
    if not session:
        await websocket.send_json({"type": "error", "message": "Session not found"})
        await websocket.close()
        return

    try:
        # Wait for start message
        initial_msg = await websocket.receive_json()
        if initial_msg.get("type") != "start":
            await websocket.send_json(
                {"type": "error", "message": "Expected 'start' message"}
            )
            return

        # Connect to Deepgram
        connected = await voice_session_manager.connect(session_id)
        if not connected:
            await websocket.send_json(
                {"type": "error", "message": "Failed to connect to speech service"}
            )
            return

        # Message pump - send transcriptions to client
        async def message_pump():
            while True:
                msg = await voice_session_manager.get_message(session_id, timeout=60.0)
                if msg is None:
                    # Timeout - send keepalive
                    continue

                if msg.type == "transcript":
                    await websocket.send_json(
                        {
                            "type": "transcript",
                            "text": msg.data["text"],
                            "is_final": msg.data["is_final"],
                            "confidence": msg.data.get("confidence", 0.0),
                        }
                    )
                elif msg.type == "status":
                    await websocket.send_json({"type": "status", **msg.data})
                elif msg.type == "error":
                    await websocket.send_json({"type": "error", "message": msg.error})

        # Start message pump task
        pump_task = asyncio.create_task(message_pump())

        # Receive audio stream
        try:
            while True:
                data = await websocket.receive_json()

                if data.get("type") == "audio":
                    audio_base64 = data.get("data", "")
                    if audio_base64:
                        await voice_session_manager.stream_base64_audio(
                            session_id, audio_base64
                        )

                elif data.get("type") == "stop":
                    break

        except WebSocketDisconnect:
            pass
        finally:
            pump_task.cancel()
            try:
                await pump_task
            except asyncio.CancelledError:
                pass

    finally:
        await voice_session_manager.close_session(session_id)


@app.get("/voice/{session_id}/transcript")
async def get_voice_transcript(session_id: str):
    """Get the full transcript for a voice session."""
    session = voice_session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "session_id": session_id,
        "full_transcript": voice_session_manager.get_full_transcript(session_id),
        "history": voice_session_manager.get_transcript_history(session_id),
    }
