from fastapi import (
    FastAPI,
    HTTPException,
    WebSocket,
    WebSocketDisconnect,
    Depends,
    UploadFile,
    File,
)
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
from auth import router as auth_router, get_current_user

# Import new Phase 1 modules
from interview_flow import interview_service
from schemas import InterviewSessionCreate, AnswerSubmission

# Import Phase 2 voice modules
from voice_session import voice_session_manager

# Import Phase 3 voice AI modules
from voice_tts import create_tts_client
from conversation_manager import conversation_manager

# Import Phase 4 analytics module
from analytics import analytics_service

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


@app.post("/resume/upload")
async def upload_resume(file: UploadFile, target_role: Optional[str] = None):
    """Upload resume file (PDF, DOCX, TXT) and analyze it."""
    import os
    import traceback

    allowed_extensions = {".pdf", ".docx", ".doc", ".txt"}
    file_ext = os.path.splitext(file.filename)[1].lower()

    print(
        f"[DEBUG] Upload request: filename={file.filename}, ext={file_ext}, target_role={target_role}"
    )

    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"File type not supported. Allowed: {', '.join(allowed_extensions)}",
        )

    try:
        content = await file.read()
        print(f"[DEBUG] File content length: {len(content)} bytes")
        print(f"[DEBUG] First 200 bytes (hex): {content[:200].hex()[:200]}")

        text = ""

        if file_ext == ".txt":
            text = content.decode("utf-8")
            print(f"[DEBUG] Extracted TXT text length: {len(text)} chars")
        elif file_ext == ".pdf":
            import PyPDF2
            import io

            print(f"[DEBUG] Processing PDF with PyPDF2...")
            try:
                pdf_reader = PyPDF2.PdfReader(io.BytesIO(content))
                print(f"[DEBUG] PDF has {len(pdf_reader.pages)} pages")
                for i, page in enumerate(pdf_reader.pages):
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
                    print(
                        f"[DEBUG] Page {i + 1} extracted {len(page_text) if page_text else 0} chars"
                    )
                print(f"[DEBUG] Total PDF text length: {len(text)} chars")
            except Exception as pdf_err:
                print(f"[DEBUG] PDF error: {pdf_err}")
                traceback.print_exc()
                raise HTTPException(
                    status_code=400,
                    detail=f"Could not read PDF file. Please ensure it's a valid PDF. Error: {str(pdf_err)}",
                )
        elif file_ext in (".docx", ".doc"):
            import docx
            import io

            print(f"[DEBUG] Processing DOCX with python-docx...")
            try:
                doc = docx.Document(io.BytesIO(content))
                for para in doc.paragraphs:
                    text += para.text + "\n"
                print(f"[DEBUG] DOCX text length: {len(text)} chars")
            except Exception as doc_err:
                print(f"[DEBUG] DOCX error: {doc_err}")
                traceback.print_exc()
                raise HTTPException(
                    status_code=400,
                    detail=f"Could not read DOCX file. Please ensure it's a valid DOCX. Error: {str(doc_err)}",
                )

        print(f"[DEBUG] Extracted text preview: {text[:300]}...")

        if not text.strip():
            print(f"[DEBUG] No text extracted from file!")
            raise HTTPException(
                status_code=400,
                detail="Could not extract text from file. The PDF may be scanned/image-based or empty.",
            )

        print(f"[DEBUG] Calling analyze_resume with {len(text)} chars of text")
        result = analyze_resume(text, target_role)
        print(f"[DEBUG] analyze_resume returned successfully")
        return result

    except HTTPException:
        raise
    except Exception as e:
        print(f"[DEBUG] Upload error: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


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


@app.get("/interviews/history")
async def get_interview_history(current_user: dict = Depends(get_current_user)):
    """Get interview history for the current user (requires authentication)."""
    from database import get_interview_history

    try:
        history = get_interview_history(str(current_user["user_id"]))
        return {"history": history}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def evaluate_interview(prompt):
    """Evaluate interview answer using Ollama Cloud (free)"""
    from ai_client import get_client, get_model

    client = get_client()
    response = client.chat(
        model=get_model("general"), messages=[{"role": "user", "content": prompt}]
    )
    return response.message.content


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


# --- NEW: Voice AI Conversation Endpoints ---


class VoiceInterviewStart(BaseModel):
    """Request to start a voice interview conversation."""

    interview_session_id: Optional[str] = None
    role: str = "Software Engineer"
    user_id: str = "anonymous"


class VoiceAnswerSubmit(BaseModel):
    """Request to submit a voice answer for scoring and next question."""

    session_id: str
    transcript: str
    answer_text: str


class VoiceMessageRequest(BaseModel):
    """Request for AI response generation."""

    session_id: str
    text: Optional[str] = None


@app.post("/voice-interview/start")
async def start_voice_interview(data: VoiceInterviewStart):
    """
    Start a new voice interview conversation.
    Returns introduction message and first question.
    """
    import uuid

    # Create conversation
    conv_session_id = str(uuid.uuid4())
    conversation_manager.create_conversation(
        session_id=conv_session_id,
        interview_session_id=data.interview_session_id,
        role=data.role,
    )

    # Generate introduction
    introduction = conversation_manager.generate_introduction(data.role)

    # Generate first question (from question_gen)
    questions = generate_questions(data.role)
    first_question = (
        questions[0]
        if questions
        else f"Tell me about your experience as a {data.role}."
    )

    # Add introduction turn
    conversation_manager.add_ai_turn(conv_session_id, introduction)

    # Add first question turn
    conversation_manager.add_ai_turn(conv_session_id, first_question)

    return {
        "session_id": conv_session_id,
        "introduction": introduction,
        "first_question": first_question,
    }


@app.post("/voice-interview/answer")
async def submit_voice_answer(data: VoiceAnswerSubmit):
    """
    Submit a voice answer for evaluation.
    Returns score and next question.
    """
    conv = conversation_manager.get_conversation(data.session_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # Get the last AI question
    last_question = None
    for turn in reversed(conv.turns):
        if turn.role == "ai" and turn.question:
            last_question = turn.question
            break

    # Evaluate the answer using existing scoring
    from scoring import evaluate_answer

    try:
        evaluation = evaluate_answer(last_question or "", data.answer_text, conv.role)
        # Extract scores in expected format
        score = {
            "content": evaluation.get("content_score", 5),
            "communication": evaluation.get("communication_score", 5),
            "technical": evaluation.get("technical_depth_score", 5),
            "confidence": evaluation.get("confidence_score", 5),
        }
    except Exception as e:
        # Fallback score if scoring fails
        score = {"content": 5, "communication": 5, "technical": 5, "confidence": 5}


@app.post("/voice-interview/complete")
async def complete_voice_interview(session_id: str):
    """
    Complete a voice interview conversation.
    Returns wrap-up message and final summary.
    """
    conv = conversation_manager.get_conversation(session_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # Generate wrap-up
    wrap_up = conversation_manager.generate_wrap_up(session_id)

    # Close conversation
    conversation_manager.close_conversation(session_id)

    return {
        "wrap_up": wrap_up,
        "summary": {
            "total_turns": len(conv.turns),
            "total_answers": conv.performance.total_answers,
            "performance": {
                "content_avg": round(conv.performance.content_avg, 1),
                "communication_avg": round(conv.performance.communication_avg, 1),
                "technical_avg": round(conv.performance.technical_avg, 1),
                "confidence_avg": round(conv.performance.confidence_avg, 1),
            },
            "strong_areas": conv.performance.strong_areas,
            "weak_areas": conv.performance.weak_areas,
        },
    }


@app.get("/voice-interview/{session_id}")
async def get_voice_interview_state(session_id: str):
    """Get current state of a voice interview conversation."""
    conv = conversation_manager.get_conversation(session_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return {
        "session_id": session_id,
        "role": conv.role,
        "is_active": conv.is_active,
        "turns": [
            {
                "role": t.role,
                "question": t.question,
                "answer": t.answer,
                "transcript": t.transcript,
                "score": t.score,
            }
            for t in conv.turns
        ],
        "performance": {
            "content_avg": conv.performance.content_avg,
            "communication_avg": conv.performance.communication_avg,
            "technical_avg": conv.performance.technical_avg,
            "confidence_avg": conv.performance.confidence_avg,
            "total_answers": conv.performance.total_answers,
            "strong_areas": conv.performance.strong_areas,
            "weak_areas": conv.performance.weak_areas,
        },
    }


@app.post("/voice-interview/tts")
async def generate_tts_audio(text: str):
    """
    Generate TTS audio for text.
    Returns base64-encoded audio.
    """
    try:
        tts_client = create_tts_client()

        audio_chunks = []

        async def on_audio(audio_bytes, is_final):
            if audio_bytes:
                import base64

                audio_chunks.append(base64.b64encode(audio_bytes).decode())

        tts_client.set_audio_callback(on_audio)
        await tts_client.connect()
        await tts_client.speak_stream(text)
        await tts_client.close()

        return {"audio": "".join(audio_chunks), "text": text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.websocket("/ws/tts/{session_id}")
async def tts_websocket(websocket: WebSocket, session_id: str):
    """
    WebSocket endpoint for streaming TTS audio.

    Protocol:
    - Client sends: {"type": "speak", "text": "..."}
    - Client sends: {"type": "stop"}
    - Server sends: {"type": "audio", "data": "<base64>", "is_final": false}
    - Server sends: {"type": "done"}
    """
    await websocket.accept()

    tts_client = create_tts_client()
    audio_queue = asyncio.Queue()

    async def audio_handler(audio_bytes, is_final):
        await audio_queue.put((audio_bytes, is_final))

    tts_client.set_audio_callback(audio_handler)

    try:
        await tts_client.connect()

        while True:
            data = await websocket.receive_json()

            if data.get("type") == "speak":
                text = data.get("text", "")
                await tts_client.speak_stream(text)
                await websocket.send_json({"type": "done"})

            elif data.get("type") == "stop":
                # Send any remaining audio
                while not audio_queue.empty():
                    audio_bytes, is_final = audio_queue.get_nowait()
                    if audio_bytes:
                        import base64

                        await websocket.send_json(
                            {
                                "type": "audio",
                                "data": base64.b64encode(audio_bytes).decode(),
                                "is_final": is_final,
                            }
                        )
                break

    except WebSocketDisconnect:
        pass
    finally:
        await tts_client.close()


# --- NEW: Analytics Endpoints ---


@app.get("/analytics/{user_id}/overview")
async def get_analytics_overview(user_id: str):
    """
    Get overall analytics overview for a user.
    """
    try:
        overview = analytics_service.get_overview(user_id)
        return overview
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analytics/{user_id}/trends")
async def get_analytics_trends(user_id: str, period: str = "week"):
    """
    Get performance trends over time.

    Query params:
    - period: "week", "month", or "day"
    """
    try:
        trends = analytics_service.get_trends(user_id, period)
        return trends
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analytics/{user_id}/voice")
async def get_voice_analytics(user_id: str):
    """
    Get voice interview specific metrics.
    """
    try:
        voice_perf = analytics_service.get_voice_performance(user_id)
        return voice_perf
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analytics/{user_id}/improvements")
async def get_improvement_suggestions(user_id: str):
    """
    Get improvement suggestions based on performance.
    """
    try:
        improvements = analytics_service.get_improvements(user_id)
        return {"improvements": improvements}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class SaveVoiceResultRequest(BaseModel):
    """Request to save voice interview results."""

    user_id: str
    role: str
    answers: List[dict]
    duration_seconds: int = 0
    avg_latency_ms: float = 0


@app.post("/analytics/voice/save")
async def save_voice_interview_result(data: SaveVoiceResultRequest):
    """
    Save completed voice interview results to database.
    """
    try:
        session_id = analytics_service.save_voice_interview_result(
            user_id=data.user_id,
            role=data.role,
            answers=data.answers,
            duration_seconds=data.duration_seconds,
            avg_latency_ms=data.avg_latency_ms,
        )
        return {"session_id": session_id, "saved": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
