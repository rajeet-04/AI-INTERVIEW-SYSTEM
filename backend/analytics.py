"""
Analytics Module

Provides analytics and performance tracking for voice interviews.
"""

from typing import Dict, List, Optional
from datetime import datetime, timedelta
import uuid

from database import (
    get_user_performance_summary,
    get_performance_trends,
    get_improvement_areas,
    save_voice_session,
    save_voice_transcript,
    save_voice_score,
    get_voice_sessions,
    get_voice_scores,
)


class AnalyticsService:
    """
    Service for calculating and retrieving analytics.
    """

    def get_overview(self, user_id: str) -> Dict:
        """
        Get overall analytics overview for a user.

        Returns:
            Dict with overview metrics and insights
        """
        summary = get_user_performance_summary(user_id)
        improvements = get_improvement_areas(user_id)

        # Determine strongest and weakest dimensions
        dimensions = [
            ("Content", summary["avg_content"]),
            ("Communication", summary["avg_communication"]),
            ("Technical", summary["avg_technical"]),
            ("Confidence", summary["avg_confidence"]),
        ]

        sorted_dims = sorted(dimensions, key=lambda x: x[1], reverse=True)
        strongest = sorted_dims[0][0] if sorted_dims else None
        weakest = sorted_dims[-1][0] if sorted_dims else None

        return {
            "total_interviews": summary["total_interviews"],
            "practice_days": summary["practice_days"],
            "average_score": summary["avg_overall"],
            "best_score": summary["best_score"],
            "worst_score": summary["worst_score"],
            "strongest_dimension": strongest,
            "weakest_dimension": weakest,
            "improvement_needed": len(improvements) > 0,
        }

    def get_trends(self, user_id: str, period: str = "week") -> Dict:
        """
        Get performance trends over time.

        Args:
            user_id: User identifier
            period: "week", "month", or "day"

        Returns:
            Dict with trend data
        """
        trends = get_performance_trends(user_id, period)

        # Calculate week-over-week change
        if len(trends) >= 2:
            current = trends[0]
            previous = trends[1]
            change = round(current["avg_overall"] - previous["avg_overall"], 1)
        else:
            change = 0

        return {
            "period": period,
            "data": trends,
            "week_over_week_change": change,
            "direction": "up" if change > 0 else ("down" if change < 0 else "stable"),
        }

    def get_voice_performance(self, user_id: str) -> Dict:
        """
        Get voice-specific performance metrics.

        Returns:
            Dict with voice interview metrics
        """
        sessions = get_voice_sessions(user_id)

        total_duration = sum(s.get("total_duration_seconds", 0) or 0 for s in sessions)
        total_words = sum(s.get("transcript_word_count", 0) or 0 for s in sessions)

        # Calculate average latency
        latencies = [
            s.get("average_latency_ms", 0)
            for s in sessions
            if s.get("average_latency_ms")
        ]
        avg_latency = sum(latencies) / len(latencies) if latencies else 0

        return {
            "total_sessions": len(sessions),
            "total_duration_minutes": round(total_duration / 60, 1),
            "total_words_spoken": total_words,
            "average_words_per_session": round(total_words / len(sessions), 0)
            if sessions
            else 0,
            "average_latency_ms": round(avg_latency, 0),
            "recent_sessions": [
                {
                    "id": s["id"],
                    "role": s["role"],
                    "date": s["started_at"],
                    "duration_seconds": s.get("total_duration_seconds"),
                    "word_count": s.get("transcript_word_count"),
                }
                for s in sessions[:5]
            ],
        }

    def get_improvements(self, user_id: str) -> List[Dict]:
        """
        Get improvement suggestions based on performance.

        Returns:
            List of improvement areas with suggestions
        """
        return get_improvement_areas(user_id)

    def save_voice_interview_result(
        self,
        user_id: str,
        role: str,
        answers: List[Dict],
        duration_seconds: int = 0,
        avg_latency_ms: float = 0,
    ) -> str:
        """
        Save a completed voice interview and return session ID.

        Args:
            user_id: User identifier
            role: Interview role
            answers: List of answer dictionaries with scores
            duration_seconds: Total interview duration
            avg_latency_ms: Average voice latency

        Returns:
            Voice session ID
        """
        session_id = str(uuid.uuid4())

        # Calculate total words
        total_words = sum(len(a.get("transcript", "").split()) for a in answers)

        # Save session
        session_data = {
            "id": session_id,
            "user_id": user_id,
            "role": role,
            "started_at": datetime.utcnow().isoformat(),
            "completed_at": datetime.utcnow().isoformat(),
            "total_duration_seconds": duration_seconds,
            "transcript_word_count": total_words,
            "average_latency_ms": avg_latency_ms,
        }
        save_voice_session(session_data)

        # Save transcripts and scores
        for i, answer in enumerate(answers):
            transcript_id = str(uuid.uuid4())

            # Save transcript
            transcript_data = {
                "id": transcript_id,
                "voice_session_id": session_id,
                "turn_index": i,
                "role": "user",
                "text": answer.get("transcript", ""),
                "word_count": len(answer.get("transcript", "").split()),
                "duration_ms": answer.get("duration_ms", 0),
            }
            save_voice_transcript(transcript_data)

            # Save score
            score = answer.get("score", {})
            if score:
                score_id = str(uuid.uuid4())
                score_data = {
                    "id": score_id,
                    "voice_session_id": session_id,
                    "transcript_id": transcript_id,
                    "content_score": score.get("content", 5),
                    "communication_score": score.get("communication", 5),
                    "technical_score": score.get("technical", 5),
                    "confidence_score": score.get("confidence", 5),
                    "weighted_score": self._calculate_weighted_score(score),
                    "strengths": score.get("strengths", []),
                    "improvements": score.get("improvements", []),
                }
                save_voice_score(score_data)

        return session_id

    def _calculate_weighted_score(self, score: Dict) -> float:
        """Calculate weighted overall score from dimension scores."""
        return round(
            score.get("content", 5) * 0.30
            + score.get("communication", 5) * 0.25
            + score.get("technical", 5) * 0.25
            + score.get("confidence", 5) * 0.20,
            1,
        )


# Global analytics service instance
analytics_service = AnalyticsService()
