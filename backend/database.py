import sqlite3
from datetime import datetime
import json

conn = sqlite3.connect("interview.db", check_same_thread=False)
cursor = conn.cursor()

# --- User Authentication Tables ---
cursor.execute("""
CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
""")

cursor.execute("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)")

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
    cursor.execute(
        """
        INSERT OR REPLACE INTO interview_sessions 
        (id, user_id, role, status, total_rounds, current_round, created_at, completed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """,
        (
            session["id"],
            session["user_id"],
            session["role"],
            session["status"],
            session["total_rounds"],
            session["current_round"],
            session["created_at"],
            session.get("completed_at"),
        ),
    )
    conn.commit()
    return True


def get_session(session_id: str) -> dict:
    cursor.execute("SELECT * FROM interview_sessions WHERE id = ?", (session_id,))
    row = cursor.fetchone()
    if not row:
        return None
    return {
        "id": row[0],
        "user_id": row[1],
        "role": row[2],
        "status": row[3],
        "total_rounds": row[4],
        "current_round": row[5],
        "created_at": row[6],
        "completed_at": row[7],
    }


def save_question(question: dict) -> bool:
    cursor.execute(
        """
        INSERT INTO session_questions 
        (id, session_id, round_number, question_text, question_type)
        VALUES (?, ?, ?, ?, ?)
    """,
        (
            question["id"],
            question["session_id"],
            question["round_number"],
            question["question_text"],
            question["question_type"],
        ),
    )
    conn.commit()
    return True


def get_session_questions(session_id: str) -> list:
    cursor.execute(
        """
        SELECT * FROM session_questions 
        WHERE session_id = ? 
        ORDER BY round_number
    """,
        (session_id,),
    )
    return [
        {
            "id": r[0],
            "session_id": r[1],
            "round_number": r[2],
            "question_text": r[3],
            "question_type": r[4],
            "created_at": r[5],
        }
        for r in cursor.fetchall()
    ]


def save_answer(answer: dict) -> bool:
    cursor.execute(
        """
        INSERT INTO session_answers (id, question_id, answer_text)
        VALUES (?, ?, ?)
    """,
        (answer["id"], answer["question_id"], answer["answer_text"]),
    )
    conn.commit()
    return True


def save_evaluation(evaluation: dict) -> bool:
    cursor.execute(
        """
        INSERT INTO evaluations 
        (id, answer_id, content_score, communication_score, 
         technical_depth_score, confidence_score, weighted_total,
         strengths, improvements, segment_mapping)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """,
        (
            evaluation["id"],
            evaluation["answer_id"],
            evaluation["content_score"],
            evaluation["communication_score"],
            evaluation["technical_depth_score"],
            evaluation["confidence_score"],
            evaluation["weighted_total"],
            json.dumps(evaluation["strengths"]),
            json.dumps(evaluation["improvements"]),
            json.dumps(evaluation.get("segment_mapping"))
            if evaluation.get("segment_mapping")
            else None,
        ),
    )
    conn.commit()
    return True


def get_interview_history(user_id: str) -> list:
    cursor.execute(
        """
        SELECT * FROM interview_history 
        WHERE user_id = ? 
        ORDER BY created_at DESC
    """,
        (user_id,),
    )
    return [
        {
            "id": r[0],
            "user_id": r[1],
            "role": r[2],
            "status": r[3],
            "total_rounds": r[4],
            "current_round": r[5],
            "created_at": r[6],
            "completed_at": r[7],
            "total_questions": r[8],
            "avg_score": r[9],
        }
        for r in cursor.fetchall()
    ]


def get_session_evaluations(session_id: str) -> list:
    cursor.execute(
        """
        SELECT e.* FROM evaluations e
        JOIN session_answers a ON e.answer_id = a.id
        JOIN session_questions q ON a.question_id = q.id
        WHERE q.session_id = ?
        ORDER BY e.created_at
    """,
        (session_id,),
    )
    return [
        {
            "id": r[0],
            "answer_id": r[1],
            "content_score": r[2],
            "communication_score": r[3],
            "technical_depth_score": r[4],
            "confidence_score": r[5],
            "weighted_total": r[6],
            "strengths": json.loads(r[7]),
            "improvements": json.loads(r[8]),
            "segment_mapping": json.loads(r[9]) if r[9] else None,
            "created_at": r[10],
        }
        for r in cursor.fetchall()
    ]


# --- NEW: Voice Interview Analytics Tables ---

# Voice interview sessions
cursor.execute("""
CREATE TABLE IF NOT EXISTS voice_sessions(
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    interview_session_id TEXT,
    role TEXT NOT NULL,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    total_duration_seconds INTEGER,
    transcript_word_count INTEGER,
    average_latency_ms REAL
)
""")

# Voice transcripts
cursor.execute("""
CREATE TABLE IF NOT EXISTS voice_transcripts(
    id TEXT PRIMARY KEY,
    voice_session_id TEXT NOT NULL,
    turn_index INTEGER NOT NULL,
    role TEXT NOT NULL,
    text TEXT,
    word_count INTEGER,
    duration_ms INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (voice_session_id) REFERENCES voice_sessions(id)
)
""")

# Voice scores (per-answer)
cursor.execute("""
CREATE TABLE IF NOT EXISTS voice_scores(
    id TEXT PRIMARY KEY,
    voice_session_id TEXT NOT NULL,
    transcript_id TEXT,
    content_score REAL NOT NULL,
    communication_score REAL NOT NULL,
    technical_score REAL NOT NULL,
    confidence_score REAL NOT NULL,
    weighted_score REAL NOT NULL,
    strengths TEXT,
    improvements TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (voice_session_id) REFERENCES voice_sessions(id)
)
""")

# Performance trends (aggregated)
cursor.execute("""
CREATE TABLE IF NOT EXISTS performance_trends(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    period_type TEXT NOT NULL,
    period_start DATE NOT NULL,
    avg_content REAL,
    avg_communication REAL,
    avg_technical REAL,
    avg_confidence REAL,
    avg_overall REAL,
    interview_count INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
""")

conn.commit()


# --- Voice Session Analytics Functions ---


def save_voice_session(session: dict) -> bool:
    """Save a voice interview session."""
    cursor.execute(
        """
        INSERT OR REPLACE INTO voice_sessions 
        (id, user_id, interview_session_id, role, started_at, completed_at,
         total_duration_seconds, transcript_word_count, average_latency_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """,
        (
            session.get("id"),
            session.get("user_id"),
            session.get("interview_session_id"),
            session.get("role"),
            session.get("started_at"),
            session.get("completed_at"),
            session.get("total_duration_seconds"),
            session.get("transcript_word_count"),
            session.get("average_latency_ms"),
        ),
    )
    conn.commit()
    return True


def save_voice_transcript(transcript: dict) -> bool:
    """Save a voice transcript segment."""
    cursor.execute(
        """
        INSERT INTO voice_transcripts 
        (id, voice_session_id, turn_index, role, text, word_count, duration_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """,
        (
            transcript.get("id"),
            transcript.get("voice_session_id"),
            transcript.get("turn_index"),
            transcript.get("role"),
            transcript.get("text"),
            transcript.get("word_count"),
            transcript.get("duration_ms"),
        ),
    )
    conn.commit()
    return True


def save_voice_score(score: dict) -> bool:
    """Save a voice answer score."""
    cursor.execute(
        """
        INSERT INTO voice_scores 
        (id, voice_session_id, transcript_id, content_score, communication_score,
         technical_score, confidence_score, weighted_score, strengths, improvements)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """,
        (
            score.get("id"),
            score.get("voice_session_id"),
            score.get("transcript_id"),
            score.get("content_score"),
            score.get("communication_score"),
            score.get("technical_score"),
            score.get("confidence_score"),
            score.get("weighted_score"),
            json.dumps(score.get("strengths")) if score.get("strengths") else None,
            json.dumps(score.get("improvements"))
            if score.get("improvements")
            else None,
        ),
    )
    conn.commit()
    return True


def get_voice_sessions(user_id: str) -> list:
    """Get all voice sessions for a user."""
    cursor.execute(
        """
        SELECT * FROM voice_sessions 
        WHERE user_id = ? 
        ORDER BY started_at DESC
    """,
        (user_id,),
    )
    return [
        {
            "id": r[0],
            "user_id": r[1],
            "interview_session_id": r[2],
            "role": r[3],
            "started_at": r[4],
            "completed_at": r[5],
            "total_duration_seconds": r[6],
            "transcript_word_count": r[7],
            "average_latency_ms": r[8],
        }
        for r in cursor.fetchall()
    ]


def get_voice_scores(voice_session_id: str) -> list:
    """Get all scores for a voice session."""
    cursor.execute(
        """
        SELECT * FROM voice_scores 
        WHERE voice_session_id = ?
        ORDER BY created_at
    """,
        (voice_session_id,),
    )
    return [
        {
            "id": r[0],
            "voice_session_id": r[1],
            "transcript_id": r[2],
            "content_score": r[3],
            "communication_score": r[4],
            "technical_score": r[5],
            "confidence_score": r[6],
            "weighted_score": r[7],
            "strengths": json.loads(r[8]) if r[8] else [],
            "improvements": json.loads(r[9]) if r[9] else [],
            "created_at": r[10],
        }
        for r in cursor.fetchall()
    ]


def get_user_performance_summary(user_id: str) -> dict:
    """Get aggregate performance summary for a user."""
    cursor.execute(
        """
        SELECT 
            COUNT(*) as total_interviews,
            COUNT(DISTINCT DATE(started_at)) as practice_days,
            AVG(content_score) as avg_content,
            AVG(communication_score) as avg_communication,
            AVG(technical_score) as avg_technical,
            AVG(confidence_score) as avg_confidence,
            AVG(weighted_score) as avg_overall,
            MAX(weighted_score) as best_score,
            MIN(weighted_score) as worst_score
        FROM voice_scores vs
        JOIN voice_sessions vss ON vs.voice_session_id = vss.id
        WHERE vss.user_id = ?
        """,
        (user_id,),
    )
    row = cursor.fetchone()
    return {
        "total_interviews": row[0] or 0,
        "practice_days": row[1] or 0,
        "avg_content": round(row[2], 1) if row[2] else 0,
        "avg_communication": round(row[3], 1) if row[3] else 0,
        "avg_technical": round(row[4], 1) if row[4] else 0,
        "avg_confidence": round(row[5], 1) if row[5] else 0,
        "avg_overall": round(row[6], 1) if row[6] else 0,
        "best_score": round(row[7], 1) if row[7] else 0,
        "worst_score": round(row[8], 1) if row[8] else 0,
    }


def get_performance_trends(user_id: str, period: str = "week") -> list:
    """Get performance trends over time."""
    date_format = "%Y-%m-%d"
    if period == "week":
        group_by = "DATE(started_at, 'weekday 0')"
    elif period == "month":
        group_by = "strftime('%Y-%m', started_at)"
    else:
        group_by = "DATE(started_at)"

    cursor.execute(
        f"""
        SELECT 
            {group_by} as period,
            AVG(content_score) as avg_content,
            AVG(communication_score) as avg_communication,
            AVG(technical_score) as avg_technical,
            AVG(confidence_score) as avg_confidence,
            AVG(weighted_score) as avg_overall,
            COUNT(*) as interview_count
        FROM voice_scores vs
        JOIN voice_sessions vss ON vs.voice_session_id = vss.id
        WHERE vss.user_id = ?
        GROUP BY {group_by}
        ORDER BY period DESC
        LIMIT 12
    """,
        (user_id,),
    )

    return [
        {
            "period": r[0],
            "avg_content": round(r[1], 1) if r[1] else 0,
            "avg_communication": round(r[2], 1) if r[2] else 0,
            "avg_technical": round(r[3], 1) if r[3] else 0,
            "avg_confidence": round(r[4], 1) if r[4] else 0,
            "avg_overall": round(r[5], 1) if r[5] else 0,
            "interview_count": r[6] or 0,
        }
        for r in cursor.fetchall()
    ]


def get_improvement_areas(user_id: str) -> list:
    """Identify areas needing improvement based on score patterns."""
    cursor.execute(
        """
        SELECT 
            'Content' as area,
            AVG(content_score) as avg_score
        FROM voice_scores vs
        JOIN voice_sessions vss ON vs.voice_session_id = vss.id
        WHERE vss.user_id = ?
        HAVING avg_score < 7
        UNION ALL
        SELECT 
            'Communication' as area,
            AVG(communication_score) as avg_score
        FROM voice_scores vs
        JOIN voice_sessions vss ON vs.voice_session_id = vss.id
        WHERE vss.user_id = ?
        HAVING avg_score < 7
        UNION ALL
        SELECT 
            'Technical' as area,
            AVG(technical_score) as avg_score
        FROM voice_scores vs
        JOIN voice_sessions vss ON vs.voice_session_id = vss.id
        WHERE vss.user_id = ?
        HAVING avg_score < 7
        UNION ALL
        SELECT 
            'Confidence' as area,
            AVG(confidence_score) as avg_score
        FROM voice_scores vs
        JOIN voice_sessions vss ON vs.voice_session_id = vss.id
        WHERE vss.user_id = ?
        HAVING avg_score < 7
    """,
        (user_id, user_id, user_id, user_id),
    )

    areas = []
    suggestions = {
        "Content": "Add more specific examples and quantifiable results to your answers",
        "Communication": "Practice structuring responses with clear beginnings, middles, and ends",
        "Technical": "Deepen technical knowledge with more detailed explanations",
        "Confidence": "Reduce filler words and pause deliberately to gather thoughts",
    }

    for r in cursor.fetchall():
        areas.append(
            {
                "area": r[0],
                "avg_score": round(r[1], 1),
                "suggestion": suggestions.get(r[0], "Practice more to improve"),
            }
        )

    return areas
