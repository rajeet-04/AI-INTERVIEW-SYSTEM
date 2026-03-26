---
phase: 01-foundation-core-features
plan: 03
type: execute
wave: 1
depends_on:
  - "01"
files_modified:
  - backend/interview_flow.py
  - backend/main.py
autonomous: true
requirements:
  - FLOW-01
  - FLOW-02
  - FLOW-03
must_haves:
  truths:
    - "Interviews support multiple question rounds with proper sequencing"
    - "Interview state persists across page refreshes"
    - "User can end interview early and receive partial scoring"
  artifacts:
    - path: "backend/interview_flow.py"
      provides: "Multi-round interview orchestration and state management"
      min_lines: 150
    - path: "backend/main.py"
      provides: "REST endpoints for interview session lifecycle"
  key_links:
    - from: "backend/interview_flow.py"
      to: "backend/database.py"
      via: "save_session, get_session helper functions"
      pattern: "from database import"
    - from: "backend/interview_flow.py"
      to: "backend/scoring.py"
      via: "evaluate_answer function"
      pattern: "from scoring import"
    - from: "backend/main.py"
      to: "backend/interview_flow.py"
      via: "InterviewFlowService class"
      pattern: "from interview_flow import"
---

<objective>
Build multi-round interview flow with state management and early termination support.

Purpose: Orchestrates the interview lifecycle — session creation, question delivery, answer submission, evaluation, and completion. Handles both full interviews and early termination with partial scoring.
Output: interview_flow.py service class + main.py endpoints
</objective>

<execution_context>
@$HOME/.config/opencode/get-shit-done/workflows/execute-plan.md
@backend/main.py
</execution_context>

<context>
@.planning/phases/01-foundation-core-features/CONTEXT.md
@.planning/phases/01-foundation-core-features/01-PLAN.md
@.planning/research/ARCHITECTURE.md
</context>

<interfaces>
<!-- Interview flow contracts -->

State Machine:
```
CREATED → ACTIVE → (QUESTION → ANSWERING → EVALUATING) × N → COMPLETED
                ↘                                      ↗
                   (early end via abandon action)
```

Core Methods:
```python
class InterviewFlowService:
    def create_session(user_id: str, role: str, total_rounds: int = 5) -> InterviewSession
    def start_session(session_id: str) -> InterviewSession
    def get_next_question(session_id: str) -> Optional[SessionQuestion]
    def submit_answer(session_id: str, question_id: str, answer_text: str) -> SessionAnswer
    def evaluate_answer(session_id: str, answer_id: str) -> Evaluation
    def complete_session(session_id: str) -> Dict
    def abandon_session(session_id: str) -> Dict  # Early termination
    def get_session_state(session_id: str) -> InterviewSessionResponse
```

API Endpoints (main.py additions):
- POST /interviews — Create new session
- POST /interviews/{id}/start — Start session
- GET /interviews/{id}/question — Get current question
- POST /interviews/{id}/answer — Submit answer
- GET /interviews/{id}/evaluation — Get current round evaluation
- POST /interviews/{id}/complete — Complete session
- POST /interviews/{id}/abandon — Early termination
- GET /interviews/{id} — Get session state
</interfaces>

<tasks>

<task type="auto">
  <name>Task 1: Create interview flow orchestration service</name>
  <files>backend/interview_flow.py</files>
  <action>
    Create backend/interview_flow.py:

    ```python
    from typing import Optional, List, Dict
    from datetime import datetime
    import uuid
    from schemas import (
        InterviewSession, InterviewSessionCreate,
        SessionQuestion, SessionQuestionCreate,
        SessionAnswer, SessionAnswerCreate,
        Evaluation, EvaluationCreate,
        InterviewSessionResponse
    )
    from database import (
        save_session, get_session, save_question, get_session_questions,
        save_answer, save_evaluation, get_session_evaluations
    )
    from scoring import evaluate_answer, evaluate_multi_round
    from question_gen import generate_interview_questions

    class InterviewFlowService:
        """Orchestrates multi-round interview flow with state management."""

        def __init__(self):
            # In-memory state for active sessions (persisted to DB on transitions)
            self._active_sessions: Dict[str, dict] = {}

        def create_session(
            self,
            user_id: str,
            role: str,
            total_rounds: int = 5
        ) -> InterviewSession:
            """Create a new interview session."""
            session = InterviewSession(
                id=str(uuid.uuid4()),
                user_id=user_id,
                role=role,
                status="created",
                total_rounds=total_rounds,
                current_round=0,
                created_at=datetime.utcnow()
            )

            # Persist to database
            save_session(session.model_dump())

            # Cache in memory for quick access
            self._active_sessions[session.id] = {
                "state": session.model_dump(),
                "questions": [],
                "answers": [],
                "evaluations": []
            }

            return session

        def start_session(self, session_id: str) -> InterviewSession:
            """Start an interview session, generating first question."""
            session_data = get_session(session_id)
            if not session_data:
                raise ValueError(f"Session {session_id} not found")

            if session_data["status"] not in ["created", "active"]:
                raise ValueError(f"Cannot start session in {session_data['status']} state")

            # Generate questions for all rounds
            role = session_data["role"]
            questions = generate_interview_questions(role, session_data["total_rounds"])

            for i, q_text in enumerate(questions, 1):
                question = SessionQuestion(
                    id=str(uuid.uuid4()),
                    session_id=session_id,
                    round_number=i,
                    question_text=q_text,
                    question_type=self._classify_question(q_text)
                )
                save_question(question.model_dump())

                if session_id in self._active_sessions:
                    self._active_sessions[session_id]["questions"].append(question)

            # Update session state
            session_data["status"] = "active"
            session_data["current_round"] = 1
            save_session(session_data)

            if session_id in self._active_sessions:
                self._active_sessions[session_id]["state"] = session_data

            return InterviewSession(**session_data)

        def _classify_question(self, question_text: str) -> str:
            """Classify question type based on content."""
            question_lower = question_text.lower()
            
            # Behavioral indicators
            behavioral_keywords = ["tell me about", "describe a time", "give an example", 
                                   "have you ever", "how would you handle"]
            if any(kw in question_lower for kw in behavioral_keywords):
                return "behavioral"
            
            # Situational indicators  
            situational_keywords = ["what would you do", "how would you", "if you were",
                                   "imagine that", "假设"]
            if any(kw in question_lower for kw in situational_keywords):
                return "situational"
            
            return "technical"

        def get_next_question(self, session_id: str) -> Optional[SessionQuestion]:
            """Get the next question in the interview sequence."""
            session_data = get_session(session_id)
            if not session_data:
                return None

            if session_data["status"] != "active":
                return None

            current_round = session_data["current_round"]
            questions = get_session_questions(session_id)

            for q in questions:
                if q["round_number"] == current_round:
                    return SessionQuestion(**q)

            return None

        def submit_answer(
            self,
            session_id: str,
            question_id: str,
            answer_text: str
        ) -> SessionAnswer:
            """Submit an answer for the current question."""
            session_data = get_session(session_id)
            if not session_data:
                raise ValueError(f"Session {session_id} not found")

            if session_data["status"] != "active":
                raise ValueError("Session is not active")

            # Save the answer
            answer = SessionAnswer(
                id=str(uuid.uuid4()),
                question_id=question_id,
                answer_text=answer_text,
                submitted_at=datetime.utcnow()
            )
            save_answer(answer.model_dump())

            if session_id in self._active_sessions:
                self._active_sessions[session_id]["answers"].append(answer)

            return answer

        def evaluate_answer(
            self,
            session_id: str,
            answer_id: str,
            role: str
        ) -> Evaluation:
            """Evaluate a submitted answer using rubric-based scoring."""
            # Get answer and question details
            from database import conn, cursor
            cursor.execute("""
                SELECT sa.answer_text, sq.question_text, sq.question_type
                FROM session_answers sa
                JOIN session_questions sq ON sa.question_id = sq.id
                WHERE sa.id = ?
            """, (answer_id,))
            row = cursor.fetchone()
            
            if not row:
                raise ValueError(f"Answer {answer_id} not found")

            answer_text, question_text, question_type = row

            # Run evaluation
            eval_result = evaluate_answer(
                question=question_text,
                answer=answer_text,
                role=role,
                question_type=question_type
            )

            # Create evaluation record
            evaluation = Evaluation(
                id=str(uuid.uuid4()),
                answer_id=answer_id,
                content_score=eval_result["content_score"],
                communication_score=eval_result["communication_score"],
                technical_depth_score=eval_result["technical_depth_score"],
                confidence_score=eval_result["confidence_score"],
                weighted_total=eval_result["weighted_total"],
                strengths=eval_result["strengths"],
                improvements=eval_result["improvements"],
                segment_mapping=eval_result.get("segment_mapping")
            )

            save_evaluation(evaluation.model_dump())

            if session_id in self._active_sessions:
                self._active_sessions[session_id]["evaluations"].append(evaluation)

            return evaluation

        def advance_round(self, session_id: str) -> InterviewSession:
            """Move to the next round or complete if finished."""
            session_data = get_session(session_id)
            if not session_data:
                raise ValueError(f"Session {session_id} not found")

            current_round = session_data["current_round"]
            total_rounds = session_data["total_rounds"]

            if current_round >= total_rounds:
                # Interview complete
                return self.complete_session(session_id)

            # Advance to next round
            session_data["current_round"] = current_round + 1
            save_session(session_data)

            if session_id in self._active_sessions:
                self._active_sessions[session_id]["state"] = session_data

            return InterviewSession(**session_data)

        def complete_session(self, session_id: str) -> Dict:
            """Complete the interview and return final evaluation."""
            session_data = get_session(session_id)
            if not session_data:
                raise ValueError(f"Session {session_id} not found")

            session_data["status"] = "completed"
            session_data["completed_at"] = datetime.utcnow().isoformat()
            save_session(session_data)

            # Get all evaluations for aggregation
            evaluations = get_session_evaluations(session_id)
            
            if evaluations:
                # Format for multi-round aggregation
                eval_list = [
                    {
                        "content_score": e["content_score"],
                        "communication_score": e["communication_score"],
                        "technical_depth_score": e["technical_depth_score"],
                        "confidence_score": e["confidence_score"],
                        "weighted_total": e["weighted_total"],
                        "strengths": e["strengths"],
                        "improvements": e["improvements"]
                    }
                    for e in evaluations
                ]
                final_evaluation = evaluate_multi_round(eval_list)
            else:
                final_evaluation = {"error": "No evaluations recorded"}

            return {
                "session": InterviewSession(**session_data),
                "final_evaluation": final_evaluation,
                "total_rounds_completed": session_data["current_round"]
            }

        def abandon_session(self, session_id: str) -> Dict:
            """Allow early termination with partial scoring (FLOW-03)."""
            session_data = get_session(session_id)
            if not session_data:
                raise ValueError(f"Session {session_id} not found")

            session_data["status"] = "abandoned"
            session_data["completed_at"] = datetime.utcnow().isoformat()
            save_session(session_data)

            # Get evaluations for partial scoring
            evaluations = get_session_evaluations(session_id)
            
            if evaluations:
                eval_list = [
                    {
                        "content_score": e["content_score"],
                        "communication_score": e["communication_score"],
                        "technical_depth_score": e["technical_depth_score"],
                        "confidence_score": e["confidence_score"],
                        "weighted_total": e["weighted_total"],
                        "strengths": e["strengths"],
                        "improvements": e["improvements"]
                    }
                    for e in evaluations
                ]
                partial_evaluation = evaluate_multi_round(eval_list)
                partial_evaluation["note"] = "Partial evaluation (interview ended early)"
            else:
                partial_evaluation = {"note": "No answers were evaluated"}

            return {
                "session": InterviewSession(**session_data),
                "partial_evaluation": partial_evaluation,
                "rounds_completed": session_data["current_round"],
                "warning": "Interview ended before completion"
            }

        def get_session_state(self, session_id: str) -> InterviewSessionResponse:
            """Get full session state including questions, answers, evaluations."""
            session_data = get_session(session_id)
            if not session_data:
                raise ValueError(f"Session {session_id} not found")

            questions = get_session_questions(session_id)
            evaluations = get_session_evaluations(session_id)

            return InterviewSessionResponse(
                id=session_data["id"],
                user_id=session_data["user_id"],
                role=session_data["role"],
                status=session_data["status"],
                total_rounds=session_data["total_rounds"],
                current_round=session_data["current_round"],
                created_at=session_data["created_at"],
                completed_at=session_data.get("completed_at"),
                questions=[SessionQuestion(**q) for q in questions],
                answers=[],  # Can be extended if needed
                evaluations=[Evaluation(**e) for e in evaluations]
            )

    # Singleton instance
    interview_service = InterviewFlowService()
    ```
  </action>
  <verify>
    <automated>python -c "from interview_flow import interview_service; print('interview_flow.py valid')"</automated>
  </verify>
  <done>Interview flow service handles create, start, question delivery, answer submission, evaluation, and completion/abandonment</done>
</task>

<task type="auto">
  <name>Task 2: Add interview session endpoints to main.py</name>
  <files>backend/main.py</files>
  <action>
    Replace backend/main.py with extended endpoints:

    ```python
    from fastapi import FastAPI, HTTPException
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel
    from typing import Optional, List
    from datetime import datetime
    import os
    from dotenv import load_dotenv

    load_dotenv()

    # Import existing modules
    from prompts import interview_prompt
    from resume_ai import analyze_resume
    from coding import evaluate_code
    from question_gen import generate_questions
    from auth import router as auth_router

    # Import new Phase 1 modules
    from interview_flow import interview_service
    from schemas import (
        InterviewSessionCreate,
        AnswerSubmission,
        ResumeAnalysisRequest,
        ResumeAnalysisResponse
    )

    app = FastAPI()

    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", 
                       "http://localhost:3000", "http://127.0.0.1:3000"],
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
                user_id=data.user_id,
                role=data.role,
                total_rounds=data.total_rounds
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
                answer_text=data.answer_text
            )
            
            # Auto-evaluate the answer
            session_data = interview_service.get_session_state(session_id)
            evaluation = interview_service.evaluate_answer(
                session_id=session_id,
                answer_id=answer.id,
                role=session_data.role
            )
            
            return {
                "answer": answer.model_dump(),
                "evaluation": evaluation.model_dump()
            }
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
                "total_rounds_completed": result["total_rounds_completed"]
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
                "warning": result["warning"]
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
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}]
        )
        return response.choices[0].message.content
    ```
  </action>
  <verify>
    <automated>python -c "from main import app; print('main.py endpoints valid')" 2>&1 | head -5</automated>
  </verify>
  <done>main.py has all interview session endpoints: create, start, question, answer, next, complete, abandon, state, history</done>
</task>

<task type="auto">
  <name>Task 3: Update question_gen.py to return structured questions</name>
  <files>backend/question_gen.py</files>
  <action>
    Replace backend/question_gen.py with structured question generation:

    ```python
    from openai import OpenAI
    import os
    import json
    from dotenv import load_dotenv

    load_dotenv()

    client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

    def generate_interview_questions(role: str, num_questions: int = 5) -> list:
        """
        Generate structured interview questions for a role.
        
        Returns list of question strings.
        """
        prompt = f"""Generate {num_questions} technical interview questions for a {role} role.
        
    Requirements:
    - Mix of question types: behavioral, technical, situational
    - Questions should be relevant to real-world {role} interviews
    - Each question should take 2-5 minutes to answer
    
    Output as a JSON array of question strings only:
    ["Question 1?", "Question 2?", ...]
    
    Do not include numbering, categories, or any text outside the JSON array.
    """

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are an expert technical interviewer."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7
        )

        raw_content = response.choices[0].message.content.strip()
        
        # Parse JSON array
        try:
            if raw_content.startswith("```"):
                raw_content = raw_content.split("```")[1]
                if raw_content.startswith("json"):
                    raw_content = raw_content[4:]
                raw_content = raw_content.strip()
            
            questions = json.loads(raw_content)
            
            # Ensure we have the right number
            if len(questions) < num_questions:
                # Generate more by repeating pattern
                while len(questions) < num_questions:
                    questions.append(questions[len(questions) % len(questions)])
            
            return questions[:num_questions]
            
        except json.JSONDecodeError as e:
            # Fallback: parse as plain text
            lines = raw_content.split('\n')
            questions = []
            for line in lines:
                line = line.strip()
                # Remove numbering like "1.", "2.", "-", etc.
                for prefix in ['1.', '2.', '3.', '4.', '5.', '- ', '* ', '• ']:
                    if line.startswith(prefix):
                        line = line[len(prefix):].strip()
                if line and '?' in line:
                    questions.append(line)
            
            return questions[:num_questions] if questions else [
                f"Tell me about your experience with {role}.",
                f"What are the key skills needed for a {role}?",
                f"Describe a challenging project you've worked on.",
                f"How do you stay updated with {role} technologies?",
                f"What would you do in the first 30 days as a {role}?"
            ]

    def generate_questions(role: str) -> str:
        """
        Legacy function for backward compatibility.
        Returns questions as a formatted string.
        """
        questions = generate_interview_questions(role, 5)
        return "\n".join([f"{i+1}. {q}" for i, q in enumerate(questions)])
    ```
  </action>
  <verify>
    <automated>python -c "from question_gen import generate_interview_questions; q = generate_interview_questions('Python Developer', 3); print(f'Generated {len(q)} questions')"</automated>
  </verify>
  <done>question_gen.py returns list of question strings for multi-round interviews</done>
</task>

</tasks>

<verification>
1. interview_flow.py exports interview_service with all methods
2. /interviews POST creates session and returns session_id
3. /interviews/{id}/start generates questions and advances state
4. /interviews/{id}/question returns current question
5. /interviews/{id}/answer submits and auto-evaluates
6. /interviews/{id}/complete returns final aggregated scores
7. /interviews/{id}/abandon returns partial scoring (FLOW-03)
8. /interviews/history/{user_id} returns user's past sessions
</verification>

<success_criteria>
- Multi-round interviews (5 rounds by default) work end-to-end
- Session state persists across page refreshes (FLOW-02)
- Early termination returns partial scoring with warning (FLOW-03)
- History endpoint returns all past sessions for a user
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundation-core-features/03-PLAN-SUMMARY.md`
</output>
