---
phase: 01-foundation-core-features
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - backend/database.py
  - backend/schemas.py
autonomous: true
requirements:
  - FLOW-01
  - FLOW-02
  - FLOW-03
must_haves:
  truths:
    - "Interview sessions persist across page refreshes"
    - "Multiple rounds tracked per session"
    - "Session can be ended early with partial scoring"
  artifacts:
    - path: "backend/database.py"
      provides: "Interview session storage"
      min_lines: 60
    - path: "backend/schemas.py"
      provides: "Pydantic models for interview data"
      exports: "InterviewSession, SessionQuestion, SessionAnswer, Evaluation"
  key_links:
    - from: "backend/schemas.py"
      to: "backend/database.py"
      via: "SQLAlchemy models"
      pattern: "class.*Model.*Base"
---

<objective>
Create database schema and Pydantic models for multi-round interview sessions.

Purpose: Foundation for all Phase 1 features — every subsequent plan depends on these schemas.
Output: Extended database.py with session tables, schemas.py with typed models
</objective>

<execution_context>
@$HOME/.config/opencode/get-shit-done/workflows/execute-plan.md
@backend/database.py
@backend/main.py
</execution_context>

<context>
@.planning/phases/01-foundation-core-features/CONTEXT.md
@.planning/research/ARCHITECTURE.md
</context>

<interfaces>
<!-- Key types and contracts downstream plans will implement against -->

From backend/schemas.py (TO BE CREATED):
```python
class InterviewSession(BaseModel):
    id: str
    user_id: str
    role: str
    status: Literal["created", "active", "completed", "abandoned"]
    total_rounds: int
    current_round: int
    created_at: datetime
    completed_at: Optional[datetime]

class SessionQuestion(BaseModel):
    id: str
    session_id: str
    round_number: int
    question_text: str
    question_type: Literal["behavioral", "technical", "situational"]

class SessionAnswer(BaseModel):
    id: str
    question_id: str
    answer_text: str
    submitted_at: datetime

class Evaluation(BaseModel):
    id: str
    answer_id: str
    content_score: float  # 1-5
    communication_score: float  # 1-5
    technical_depth_score: float  # 1-5
    confidence_score: float  # 1-5
    weighted_total: float  # 0-100
    strengths: List[str]
    improvements: List[str]
    segment_mapping: Optional[dict]  # {"content": "first paragraph", ...}
```

From backend/database.py (CURRENT):
```python
conn = sqlite3.connect("interview.db", check_same_thread=False)
# tables: users, interviews, coding
```
</interfaces>

<tasks>

<task type="auto">
  <name>Task 1: Create Pydantic schemas for interview data</name>
  <files>backend/schemas.py</files>
  <action>
    Create backend/schemas.py with Pydantic models:

    ```python
    from pydantic import BaseModel
    from typing import Optional, List, Literal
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
        status: Literal["created", "active", "completed", "abandoned"] = "created"
        total_rounds: int = 5
        current_round: int = 0
        created_at: datetime = Field(default_factory=datetime.utcnow)
        completed_at: Optional[datetime] = None

    class SessionQuestionCreate(BaseModel):
        session_id: str
        round_number: int
        question_text: str
        question_type: Literal["behavioral", "technical", "situational"] = "technical"

    class SessionQuestion(BaseModel):
        id: str = Field(default_factory=lambda: str(uuid.uuid4()))
        session_id: str
        round_number: int
        question_text: str
        question_type: Literal["behavioral", "technical", "situational"]
        created_at: datetime = Field(default_factory=datetime.utcnow)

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
        weighted_total: float  # Calculated: content*0.3 + comm*0.25 + tech*0.25 + conf*0.2, scaled to 0-100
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
    ```

    The weighted_total calculation: (content*0.30 + communication*0.25 + technical_depth*0.25 + confidence*0.20) * 20
  </action>
  <verify>
    <automated>python -c "from schemas import InterviewSession, SessionQuestion, SessionAnswer, Evaluation; print('schemas.py valid')"</automated>
  </verify>
  <done>backend/schemas.py exists with all Pydantic models exported</done>
</task>

<task type="auto">
  <name>Task 2: Extend database schema for interview sessions</name>
  <files>backend/database.py</files>
  <action>
    Replace the entire database.py content with extended schema supporting multi-round interviews:

    ```python
    import sqlite3
    from datetime import datetime
    import json

    conn = sqlite3.connect("interview.db", check_same_thread=False)
    cursor = conn.cursor()

    # --- Existing tables ---
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS interviews(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT,
        answer TEXT,
        score INTEGER
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS coding(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT,
        feedback TEXT
    )
    """)

    # --- NEW: Interview Sessions (multi-round) ---
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS interview_sessions(
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        role TEXT NOT NULL,
        status TEXT DEFAULT 'created',
        total_rounds INTEGER DEFAULT 5,
        current_round INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )
    """)

    # --- NEW: Session Questions ---
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS session_questions(
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        round_number INTEGER NOT NULL,
        question_text TEXT NOT NULL,
        question_type TEXT DEFAULT 'technical',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (session_id) REFERENCES interview_sessions(id)
    )
    """)

    # --- NEW: Session Answers ---
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS session_answers(
        id TEXT PRIMARY KEY,
        question_id TEXT NOT NULL,
        answer_text TEXT NOT NULL,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (question_id) REFERENCES session_questions(id)
    )
    """)

    # --- NEW: Evaluations (rubric-based) ---
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS evaluations(
        id TEXT PRIMARY KEY,
        answer_id TEXT NOT NULL,
        content_score REAL NOT NULL,
        communication_score REAL NOT NULL,
        technical_depth_score REAL NOT NULL,
        confidence_score REAL NOT NULL,
        weighted_total REAL NOT NULL,
        strengths TEXT NOT NULL,
        improvements TEXT NOT NULL,
        segment_mapping TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (answer_id) REFERENCES session_answers(id)
    )
    """)

    # --- NEW: Interview History View ---
    cursor.execute("""
    CREATE VIEW IF NOT EXISTS interview_history AS
    SELECT 
        s.id,
        s.user_id,
        s.role,
        s.status,
        s.total_rounds,
        s.current_round,
        s.created_at,
        s.completed_at,
        COUNT(DISTINCT q.id) as total_questions,
        AVG(e.weighted_total) as avg_score
    FROM interview_sessions s
    LEFT JOIN session_questions q ON s.id = q.session_id
    LEFT JOIN session_answers a ON q.id = a.question_id
    LEFT JOIN evaluations e ON a.id = e.answer_id
    GROUP BY s.id
    """)

    conn.commit()

    # --- Helper functions ---
    def save_session(session: dict) -> bool:
        cursor.execute("""
            INSERT OR REPLACE INTO interview_sessions 
            (id, user_id, role, status, total_rounds, current_round, created_at, completed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            session['id'],
            session['user_id'],
            session['role'],
            session['status'],
            session['total_rounds'],
            session['current_round'],
            session['created_at'],
            session.get('completed_at')
        ))
        conn.commit()
        return True

    def get_session(session_id: str) -> dict:
        cursor.execute("SELECT * FROM interview_sessions WHERE id = ?", (session_id,))
        row = cursor.fetchone()
        if not row:
            return None
        return {
            'id': row[0],
            'user_id': row[1],
            'role': row[2],
            'status': row[3],
            'total_rounds': row[4],
            'current_round': row[5],
            'created_at': row[6],
            'completed_at': row[7]
        }

    def save_question(question: dict) -> bool:
        cursor.execute("""
            INSERT INTO session_questions 
            (id, session_id, round_number, question_text, question_type)
            VALUES (?, ?, ?, ?, ?)
        """, (
            question['id'],
            question['session_id'],
            question['round_number'],
            question['question_text'],
            question['question_type']
        ))
        conn.commit()
        return True

    def get_session_questions(session_id: str) -> list:
        cursor.execute("""
            SELECT * FROM session_questions 
            WHERE session_id = ? 
            ORDER BY round_number
        """, (session_id,))
        return [
            {'id': r[0], 'session_id': r[1], 'round_number': r[2], 
             'question_text': r[3], 'question_type': r[4], 'created_at': r[5]}
            for r in cursor.fetchall()
        ]

    def save_answer(answer: dict) -> bool:
        cursor.execute("""
            INSERT INTO session_answers (id, question_id, answer_text)
            VALUES (?, ?, ?)
        """, (answer['id'], answer['question_id'], answer['answer_text']))
        conn.commit()
        return True

    def save_evaluation(evaluation: dict) -> bool:
        cursor.execute("""
            INSERT INTO evaluations 
            (id, answer_id, content_score, communication_score, 
             technical_depth_score, confidence_score, weighted_total,
             strengths, improvements, segment_mapping)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            evaluation['id'],
            evaluation['answer_id'],
            evaluation['content_score'],
            evaluation['communication_score'],
            evaluation['technical_depth_score'],
            evaluation['confidence_score'],
            evaluation['weighted_total'],
            json.dumps(evaluation['strengths']),
            json.dumps(evaluation['improvements']),
            json.dumps(evaluation.get('segment_mapping')) if evaluation.get('segment_mapping') else None
        ))
        conn.commit()
        return True

    def get_interview_history(user_id: str) -> list:
        cursor.execute("""
            SELECT * FROM interview_history 
            WHERE user_id = ? 
            ORDER BY created_at DESC
        """, (user_id,))
        return [
            {'id': r[0], 'user_id': r[1], 'role': r[2], 'status': r[3],
             'total_rounds': r[4], 'current_round': r[5], 
             'created_at': r[6], 'completed_at': r[7],
             'total_questions': r[8], 'avg_score': r[9]}
            for r in cursor.fetchall()
        ]

    def get_session_evaluations(session_id: str) -> list:
        cursor.execute("""
            SELECT e.* FROM evaluations e
            JOIN session_answers a ON e.answer_id = a.id
            JOIN session_questions q ON a.question_id = q.id
            WHERE q.session_id = ?
            ORDER BY e.created_at
        """, (session_id,))
        return [
            {'id': r[0], 'answer_id': r[1], 'content_score': r[2],
             'communication_score': r[3], 'technical_depth_score': r[4],
             'confidence_score': r[5], 'weighted_total': r[6],
             'strengths': json.loads(r[7]), 'improvements': json.loads(r[8]),
             'segment_mapping': json.loads(r[9]) if r[9] else None, 'created_at': r[10]}
            for r in cursor.fetchall()
        ]
    ```
  </action>
  <verify>
    <automated>python -c "from database import save_session, get_session, get_interview_history; print('database.py helpers valid')"</automated>
  </verify>
  <done>Database has interview_sessions, session_questions, session_answers, evaluations tables with helper functions</done>
</task>

</tasks>

<verification>
1. schemas.py imports without errors
2. database.py creates all 4 new tables
3. Helper functions (save_session, get_session, etc.) exist and work
4. interview_history view joins data correctly
</verification>

<success_criteria>
- backend/schemas.py exports InterviewSession, SessionQuestion, SessionAnswer, Evaluation models
- backend/database.py has 4 new tables: interview_sessions, session_questions, session_answers, evaluations
- Helper functions exist for CRUD operations on all tables
- Interview history view aggregates scores correctly
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundation-core-features/01-PLAN-SUMMARY.md`
</output>
