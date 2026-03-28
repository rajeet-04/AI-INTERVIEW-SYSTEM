from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import datetime
import uuid


class InterviewSessionCreate(BaseModel):
    user_id: str
    role: str
    total_rounds: int = 5


class InterviewSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    role: str
    status: str = "created"
    total_rounds: int = 5
    current_round: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None

    @validator("status")
    def validate_status(cls, v):
        valid = ["created", "active", "completed", "abandoned"]
        if v not in valid:
            raise ValueError(f"status must be one of {valid}")
        return v


class SessionQuestionCreate(BaseModel):
    session_id: str
    round_number: int
    question_text: str
    question_type: str = "technical"


class SessionQuestion(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    round_number: int
    question_text: str
    question_type: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    @validator("question_type")
    def validate_question_type(cls, v):
        valid = ["behavioral", "technical", "situational"]
        if v not in valid:
            raise ValueError(f"question_type must be one of {valid}")
        return v


class SessionAnswerCreate(BaseModel):
    question_id: str
    answer_text: str


class SessionAnswer(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question_id: str
    answer_text: str
    submitted_at: datetime = Field(default_factory=datetime.utcnow)


class EvaluationCreate(BaseModel):
    answer_id: str
    content_score: float  # 1-5
    communication_score: float  # 1-5
    technical_depth_score: float  # 1-5
    confidence_score: float  # 1-5
    strengths: List[str]
    improvements: List[str]
    segment_mapping: Optional[dict] = None


class Evaluation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    answer_id: str
    content_score: float
    communication_score: float
    technical_depth_score: float
    confidence_score: float
    weighted_total: float  # Calculated: content*0.30 + comm*0.25 + tech*0.25 + conf*0.20, scaled to 0-100
    strengths: List[str]
    improvements: List[str]
    segment_mapping: Optional[dict]
    created_at: datetime = Field(default_factory=datetime.utcnow)


class InterviewSessionResponse(BaseModel):
    id: str
    user_id: str
    role: str
    status: str
    total_rounds: int
    current_round: int
    created_at: datetime
    completed_at: Optional[datetime]
    questions: List[SessionQuestion] = []
    answers: List[SessionAnswer] = []
    evaluations: List[Evaluation] = []


# Request/Response models for API
class AnswerSubmission(BaseModel):
    question_id: str
    answer_text: str
