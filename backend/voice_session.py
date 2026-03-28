"""
Voice Session Management

Manages active voice interview sessions, handles WebSocket connections,
and routes audio to Deepgram STT.
"""

import asyncio
import json
import logging
from typing import Dict, Optional, List, Callable
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
import uuid

from voice_stt import DeepgramSTTClient, TranscriptionResult, create_stt_client

logger = logging.getLogger(__name__)


class SessionState(Enum):
    PENDING = "pending"
    CONNECTING = "connecting"
    ACTIVE = "active"
    PAUSED = "paused"
    CLOSED = "closed"


@dataclass
class VoiceSession:
    """Represents an active voice interview session."""

    session_id: str
    interview_session_id: Optional[str]
    user_id: str
    state: SessionState
    created_at: datetime = field(default_factory=datetime.utcnow)
    connected_at: Optional[datetime] = None
    transcript_history: List[dict] = field(default_factory=list)
    last_transcript: Optional[str] = None
    final_transcripts: List[str] = field(default_factory=list)


@dataclass
class VoiceMessage:
    """Represents a message in the voice WebSocket protocol."""

    type: str  # audio, transcript, error, status
    data: Optional[dict] = None
    error: Optional[str] = None


class VoiceSessionManager:
    """
    Manages voice interview sessions and WebSocket connections.

    Responsibilities:
    - Create/manage voice sessions
    - Route audio to Deepgram STT
    - Handle transcription results
    - Broadcast to connected clients
    """

    def __init__(self):
        self._sessions: Dict[str, VoiceSession] = {}
        self._connections: Dict[str, asyncio.Queue] = {}  # session_id -> message queue
        self._stt_clients: Dict[str, DeepgramSTTClient] = {}
        self._locks: Dict[str, asyncio.Lock] = {}

    def _get_lock(self, session_id: str) -> asyncio.Lock:
        """Get or create a lock for a session."""
        if session_id not in self._locks:
            self._locks[session_id] = asyncio.Lock()
        return self._locks[session_id]

    async def create_session(
        self,
        session_id: str,
        interview_session_id: Optional[str] = None,
        user_id: str = "anonymous",
    ) -> VoiceSession:
        """
        Create a new voice session.

        Args:
            session_id: Unique identifier for the voice session
            interview_session_id: Associated interview session (if any)
            user_id: User identifier

        Returns:
            Created VoiceSession instance
        """
        session = VoiceSession(
            session_id=session_id,
            interview_session_id=interview_session_id,
            user_id=user_id,
            state=SessionState.PENDING,
        )

        self._sessions[session_id] = session
        self._connections[session_id] = asyncio.Queue()

        logger.info(f"Created voice session: {session_id}")
        return session

    async def connect(self, session_id: str) -> bool:
        """
        Connect a voice session to Deepgram STT.

        Args:
            session_id: The voice session to connect

        Returns:
            True if connection successful
        """
        if session_id not in self._sessions:
            logger.error(f"Session not found: {session_id}")
            return False

        session = self._sessions[session_id]
        session.state = SessionState.CONNECTING

        try:
            # Create Deepgram client with callback
            stt_client = create_stt_client()

            def on_transcript(result: TranscriptionResult):
                """Handle transcription result."""
                self._handle_transcript(session_id, result)

            def on_error(error: str):
                """Handle STT error."""
                self._handle_error(session_id, error)

            stt_client.set_transcription_callback(on_transcript)
            stt_client.set_error_callback(on_error)

            # Connect to Deepgram
            await stt_client.connect()

            self._stt_clients[session_id] = stt_client

            session.state = SessionState.ACTIVE
            session.connected_at = datetime.utcnow()

            # Send ready status
            await self._send_message(
                session_id,
                VoiceMessage(
                    type="status",
                    data={"state": "ready", "message": "Connected to speech service"},
                ),
            )

            logger.info(f"Voice session connected: {session_id}")
            return True

        except Exception as e:
            session.state = SessionState.CLOSED
            logger.error(f"Failed to connect session {session_id}: {e}")
            await self._send_message(
                session_id,
                VoiceMessage(type="error", error=f"Connection failed: {str(e)}"),
            )
            return False

    async def stream_audio(self, session_id: str, audio_data: bytes):
        """
        Stream audio data for transcription.

        Args:
            session_id: The voice session
            audio_data: Raw PCM audio bytes
        """
        if session_id not in self._sessions:
            logger.warning(f"Session not found for audio: {session_id}")
            return

        if session_id not in self._stt_clients:
            logger.warning(f"STT client not connected: {session_id}")
            return

        try:
            await self._stt_clients[session_id].stream_audio(audio_data)
        except Exception as e:
            logger.error(f"Audio streaming error for {session_id}: {e}")
            await self._send_message(
                session_id,
                VoiceMessage(type="error", error=f"Audio streaming error: {str(e)}"),
            )

    async def stream_base64_audio(self, session_id: str, base64_audio: str):
        """
        Stream base64-encoded audio.

        Args:
            session_id: The voice session
            base64_audio: Base64-encoded audio data
        """
        import base64

        audio_bytes = base64.b64decode(base64_audio)
        await self.stream_audio(session_id, audio_bytes)

    def _handle_transcript(self, session_id: str, result: TranscriptionResult):
        """Handle transcription result from STT."""
        if session_id not in self._sessions:
            return

        session = self._sessions[session_id]

        # Update session state
        session.last_transcript = result.text
        if result.is_final:
            session.final_transcripts.append(result.text)

        # Store in history
        transcript_entry = {
            "text": result.text,
            "is_final": result.is_final,
            "confidence": result.confidence,
            "timestamp": datetime.utcnow().isoformat(),
        }
        session.transcript_history.append(transcript_entry)

        # Queue message for WebSocket broadcast
        asyncio.create_task(
            self._send_message(
                session_id,
                VoiceMessage(
                    type="transcript",
                    data={
                        "text": result.text,
                        "is_final": result.is_final,
                        "confidence": result.confidence,
                    },
                ),
            )
        )

    def _handle_error(self, session_id: str, error: str):
        """Handle error from STT."""
        asyncio.create_task(
            self._send_message(session_id, VoiceMessage(type="error", error=error))
        )

    async def _send_message(self, session_id: str, message: VoiceMessage):
        """Send message to WebSocket client."""
        if session_id in self._connections:
            await self._connections[session_id].put(message)

    async def get_message(
        self, session_id: str, timeout: float = 30.0
    ) -> Optional[VoiceMessage]:
        """
        Get next message for a session (for WebSocket handler).

        Args:
            session_id: The voice session
            timeout: Timeout in seconds

        Returns:
            VoiceMessage or None if timeout
        """
        if session_id not in self._connections:
            return None

        try:
            return await asyncio.wait_for(
                self._connections[session_id].get(), timeout=timeout
            )
        except asyncio.TimeoutError:
            return None

    async def close_session(self, session_id: str):
        """
        Close a voice session and cleanup resources.

        Args:
            session_id: The voice session to close
        """
        if session_id not in self._sessions:
            return

        session = self._sessions[session_id]
        session.state = SessionState.CLOSED

        # Close STT client
        if session_id in self._stt_clients:
            await self._stt_clients[session_id].close()
            del self._stt_clients[session_id]

        # Clear connections
        if session_id in self._connections:
            del self._connections[session_id]

        # Clear lock
        if session_id in self._locks:
            del self._locks[session_id]

        logger.info(f"Voice session closed: {session_id}")

    def get_session(self, session_id: str) -> Optional[VoiceSession]:
        """Get a voice session by ID."""
        return self._sessions.get(session_id)

    def get_transcript_history(self, session_id: str) -> List[dict]:
        """Get transcript history for a session."""
        session = self._sessions.get(session_id)
        if session:
            return session.transcript_history
        return []

    def get_full_transcript(self, session_id: str) -> str:
        """Get concatenated final transcripts."""
        session = self._sessions.get(session_id)
        if session:
            return " ".join(session.final_transcripts)
        return ""


# Global session manager instance
voice_session_manager = VoiceSessionManager()
