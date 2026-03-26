from typing import Optional, List, Dict
from datetime import datetime
import uuid
from schemas import (
    InterviewSession,
    InterviewSessionCreate,
    SessionQuestion,
    SessionQuestionCreate,
    SessionAnswer,
    SessionAnswerCreate,
    Evaluation,
    EvaluationCreate,
    InterviewSessionResponse,
)
from database import (
    save_session,
    get_session,
    save_question,
    get_session_questions,
    save_answer,
    save_evaluation,
    get_session_evaluations,
)
from scoring import evaluate_answer, evaluate_multi_round
from question_gen import generate_interview_questions


class InterviewFlowService:
    """Orchestrates multi-round interview flow with state management."""

    def __init__(self):
        # In-memory state for active sessions (persisted to DB on transitions)
        self._active_sessions: Dict[str, dict] = {}

    def create_session(
        self, user_id: str, role: str, total_rounds: int = 5
    ) -> InterviewSession:
        """Create a new interview session."""
        session = InterviewSession(
            id=str(uuid.uuid4()),
            user_id=user_id,
            role=role,
            status="created",
            total_rounds=total_rounds,
            current_round=0,
            created_at=datetime.utcnow(),
        )

        # Persist to database
        save_session(session.model_dump())

        # Cache in memory for quick access
        self._active_sessions[session.id] = {
            "state": session.model_dump(),
            "questions": [],
            "answers": [],
            "evaluations": [],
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
                question_type=self._classify_question(q_text),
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
        behavioral_keywords = [
            "tell me about",
            "describe a time",
            "give an example",
            "have you ever",
            "how would you handle",
        ]
        if any(kw in question_lower for kw in behavioral_keywords):
            return "behavioral"

        # Situational indicators
        situational_keywords = [
            "what would you do",
            "how would you",
            "if you were",
            "imagine that",
            "假设",
        ]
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
        self, session_id: str, question_id: str, answer_text: str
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
            submitted_at=datetime.utcnow(),
        )
        save_answer(answer.model_dump())

        if session_id in self._active_sessions:
            self._active_sessions[session_id]["answers"].append(answer)

        return answer

    def evaluate_answer(self, session_id: str, answer_id: str, role: str) -> Evaluation:
        """Evaluate a submitted answer using rubric-based scoring."""
        # Get answer and question details
        from database import conn, cursor

        cursor.execute(
            """
            SELECT sa.answer_text, sq.question_text, sq.question_type
            FROM session_answers sa
            JOIN session_questions sq ON sa.question_id = sq.id
            WHERE sa.id = ?
        """,
            (answer_id,),
        )
        row = cursor.fetchone()

        if not row:
            raise ValueError(f"Answer {answer_id} not found")

        answer_text, question_text, question_type = row

        # Run evaluation
        eval_result = evaluate_answer(
            question=question_text,
            answer=answer_text,
            role=role,
            question_type=question_type,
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
            segment_mapping=eval_result.get("segment_mapping"),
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
                    "improvements": e["improvements"],
                }
                for e in evaluations
            ]
            final_evaluation = evaluate_multi_round(eval_list)
        else:
            final_evaluation = {"error": "No evaluations recorded"}

        return {
            "session": InterviewSession(**session_data),
            "final_evaluation": final_evaluation,
            "total_rounds_completed": session_data["current_round"],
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
                    "improvements": e["improvements"],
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
            "warning": "Interview ended before completion",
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
            evaluations=[Evaluation(**e) for e in evaluations],
        )


# Singleton instance
interview_service = InterviewFlowService()
