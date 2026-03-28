"""
Conversation Manager for Voice Interviews

Handles the conversational flow of voice interviews:
- Generates contextual follow-up questions
- Tracks conversation state
- Adapts question difficulty based on performance
"""

import asyncio
from typing import Dict, List, Optional, Callable
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
import os

# Use Ollama Cloud (free) instead of OpenAI
from ai_client import get_client, get_model


class QuestionType(Enum):
    INITIAL = "initial"
    FOLLOW_UP = "follow_up"
    CLARIFICATION = "clarification"
    CHALLENGE = "challenge"
    WRAP_UP = "wrap_up"


@dataclass
class ConversationTurn:
    """Represents a single turn in the conversation."""

    role: str  # "ai" or "user"
    question: Optional[str] = None
    answer: Optional[str] = None
    transcript: Optional[str] = None
    timestamp: datetime = field(default_factory=datetime.utcnow)
    score: Optional[dict] = None


@dataclass
class PerformanceSummary:
    """Summary of user's performance across dimensions."""

    content_avg: float = 0.0
    communication_avg: float = 0.0
    technical_avg: float = 0.0
    confidence_avg: float = 0.0
    strong_areas: List[str] = field(default_factory=list)
    weak_areas: List[str] = field(default_factory=list)
    total_answers: int = 0


@dataclass
class VoiceConversationState:
    """State for a voice interview conversation."""

    session_id: str
    interview_session_id: Optional[str]
    role: str
    turns: List[ConversationTurn] = field(default_factory=list)
    performance: PerformanceSummary = field(default_factory=PerformanceSummary)
    current_phase: str = "introduction"
    is_active: bool = True
    started_at: datetime = field(default_factory=datetime.utcnow)


class ConversationManager:
    """
    Manages voice interview conversations with adaptive flow.

    Features:
    - Contextual question generation
    - Performance tracking
    - Adaptive difficulty adjustment
    - Natural conversation flow
    """

    def __init__(self):
        self._conversations: Dict[str, VoiceConversationState] = {}
        self._openai_client = None

    @property
    def openai(self):
        """Lazy initialization of Ollama Cloud client."""
        if self._openai_client is None:
            self._openai_client = get_client()
        return self._openai_client

    def create_conversation(
        self,
        session_id: str,
        interview_session_id: Optional[str] = None,
        role: str = "Software Engineer",
    ) -> VoiceConversationState:
        """Create a new voice conversation."""
        state = VoiceConversationState(
            session_id=session_id, interview_session_id=interview_session_id, role=role
        )
        self._conversations[session_id] = state
        return state

    def get_conversation(self, session_id: str) -> Optional[VoiceConversationState]:
        """Get conversation state by session ID."""
        return self._conversations.get(session_id)

    def add_ai_turn(
        self,
        session_id: str,
        question: str,
        question_type: QuestionType = QuestionType.INITIAL,
    ) -> ConversationTurn:
        """Add an AI turn (question) to the conversation."""
        state = self._conversations.get(session_id)
        if not state:
            raise ValueError(f"Conversation not found: {session_id}")

        turn = ConversationTurn(role="ai", question=question)
        state.turns.append(turn)
        return turn

    def add_user_turn(
        self,
        session_id: str,
        answer: str,
        transcript: str,
        score: Optional[dict] = None,
    ) -> ConversationTurn:
        """Add a user turn (answer) to the conversation."""
        state = self._conversations.get(session_id)
        if not state:
            raise ValueError(f"Conversation not found: {session_id}")

        # Find the last AI turn to pair with this answer
        last_ai_turn = None
        for turn in reversed(state.turns):
            if turn.role == "ai" and turn.answer is None:
                last_ai_turn = turn
                break

        if last_ai_turn:
            last_ai_turn.answer = answer
            last_ai_turn.transcript = transcript
            last_ai_turn.score = score
            turn = last_ai_turn
        else:
            # Create a standalone user turn
            turn = ConversationTurn(
                role="user", answer=answer, transcript=transcript, score=score
            )
            state.turns.append(turn)

        # Update performance summary
        if score:
            self._update_performance(state, score)

        return turn

    def _update_performance(self, state: VoiceConversationState, score: dict):
        """Update performance summary with new score."""
        perf = state.performance
        perf.total_answers += 1

        # Update running averages
        n = perf.total_answers
        if "content" in score:
            perf.content_avg = ((perf.content_avg * (n - 1)) + score["content"]) / n
        if "communication" in score:
            perf.communication_avg = (
                (perf.communication_avg * (n - 1)) + score["communication"]
            ) / n
        if "technical" in score:
            perf.technical_avg = (
                (perf.technical_avg * (n - 1)) + score["technical"]
            ) / n
        if "confidence" in score:
            perf.confidence_avg = (
                (perf.confidence_avg * (n - 1)) + score["confidence"]
            ) / n

        # Determine strong/weak areas
        areas = [
            ("Content", perf.content_avg),
            ("Communication", perf.communication_avg),
            ("Technical", perf.technical_avg),
            ("Confidence", perf.confidence_avg),
        ]

        # Top and bottom areas
        sorted_areas = sorted(areas, key=lambda x: x[1], reverse=True)
        perf.strong_areas = [a[0] for a in sorted_areas[:2] if a[1] >= 7]
        perf.weak_areas = [a[0] for a in sorted_areas[-2:] if a[1] < 6]

    def generate_follow_up_question(
        self, session_id: str, last_answer: str, last_question: str
    ) -> str:
        """
        Generate a contextual follow-up question based on the last answer.

        Args:
            session_id: Conversation session ID
            last_answer: User's last answer
            last_question: The question that was answered

        Returns:
            Follow-up question string
        """
        state = self._conversations.get(session_id)
        if not state:
            raise ValueError(f"Conversation not found: {session_id}")

        # Use GPT to generate contextual follow-up
        performance_context = ""
        if state.performance.total_answers > 0:
            perf = state.performance
            performance_context = f"""
Performance so far:
- Content: {perf.content_avg:.1f}/10
- Communication: {perf.communication_avg:.1f}/10
- Technical: {perf.technical_avg:.1f}/10
- Confidence: {perf.confidence_avg:.1f}/10

Strong areas: {", ".join(perf.strong_areas) if perf.strong_areas else "None identified"}
Areas to explore: {", ".join(perf.weak_areas) if perf.weak_areas else "None identified"}
"""

        prompt = f"""You are conducting a voice interview for a {state.role} position.

Previous question: {last_question}
Candidate's answer: {last_answer}

{performance_context}

Generate a natural follow-up question that:
1. Deepens the response from the previous answer
2. Addresses any weak areas identified
3. Sounds conversational, not robotic
4. Is 1-2 sentences maximum

Respond with ONLY the question, no quotes or prefixes."""

        try:
            response = self.openai.chat.completions.create(
                model=get_model("general"),
                messages=[{"role": "user", "content": prompt}],
                max_tokens=100,
                temperature=0.7,
            )
            question = response.choices[0].message.content.strip()
            return question
        except Exception as e:
            # Fallback to basic follow-up
            return "Could you elaborate on that experience?"

    def generate_introduction(self, role: str, company: str = "the company") -> str:
        """Generate interview introduction."""
        prompt = f"""Generate a brief, welcoming introduction for a voice interview.
Role: {role}
Company: {company}

The introduction should:
1. Greet the candidate warmly
2. Briefly explain the interview format (voice-based, conversational)
3. Set expectations (3-5 questions, real-time feedback)
4. Be 2-3 sentences maximum

Respond with ONLY the introduction text."""

        try:
            response = self.openai.chat.completions.create(
                model=get_model("general"),
                messages=[{"role": "user", "content": prompt}],
                max_tokens=150,
                temperature=0.7,
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            return f"Hi there! Welcome to your {role} interview. I'll be asking you a few questions, and you can respond naturally by speaking. Let's get started!"

    def generate_wrap_up(self, session_id: str) -> str:
        """Generate interview wrap-up message."""
        state = self._conversations.get(session_id)
        if not state:
            return "Thank you for your time today. That concludes our interview."

        perf = state.performance
        summary_points = []

        if perf.strong_areas:
            summary_points.append(
                f"You demonstrated strong {', '.join(perf.strong_areas).lower()}"
            )
        if perf.weak_areas:
            summary_points.append(
                f"Consider practicing more on {', '.join(perf.weak_areas).lower()}"
            )

        prompt = f"""Generate a brief wrap-up for a voice interview.

Interview performance:
- Total answers: {perf.total_answers}
- Average scores: Content {perf.content_avg:.1f}, Communication {perf.communication_avg:.1f}, Technical {perf.technical_avg:.1f}, Confidence {perf.confidence_avg:.1f}
- Strong areas: {", ".join(perf.strong_areas) if perf.strong_areas else "Not identified"}
- Areas to improve: {", ".join(perf.weak_areas) if perf.weak_areas else "Not identified"}

The wrap-up should:
1. Thank the candidate
2. Provide 1-2 specific takeaways
3. Encourage practice
4. Be warm and supportive
5. Be 2-4 sentences maximum

Respond with ONLY the wrap-up text."""

        try:
            response = self.openai.chat.completions.create(
                model=get_model("general"),
                messages=[{"role": "user", "content": prompt}],
                max_tokens=200,
                temperature=0.7,
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            return f"Thank you for completing the interview! You answered {perf.total_answers} questions. Remember to practice and review the feedback. Good luck with your job search!"

    def close_conversation(self, session_id: str):
        """Close a conversation."""
        if session_id in self._conversations:
            self._conversations[session_id].is_active = False


# Global conversation manager instance
conversation_manager = ConversationManager()
