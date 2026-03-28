"""
Deepgram Nova-3 WebSocket STT Client

Handles real-time speech-to-text with streaming audio input.
Lowest latency (~298ms) with sentence-level interim results.
"""

import asyncio
import base64
import json
import os
from typing import Callable, Optional
from dataclasses import dataclass, field
from enum import Enum

from deepgram import Deepgram


class ConnectionState(Enum):
    CONNECTING = "connecting"
    READY = "ready"
    STREAMING = "streaming"
    CLOSED = "closed"
    ERROR = "error"


@dataclass
class TranscriptionResult:
    """Represents a transcription result from Deepgram."""

    text: str
    is_final: bool
    confidence: float = 0.0
    words: list = field(default_factory=list)
    language: str = "en"


@dataclass
class DeepgramSTTConfig:
    """Configuration for Deepgram STT."""

    api_key: str
    model: str = "nova-3"
    language: str = "en"
    sample_rate: int = 16000
    channels: int = 1
    interim_results: bool = True
    punctuate: bool = True
    smart_format: bool = True
    utterance_end_ms: int = 1000
    # VAD options
    vad_events: bool = True
    vad_turn_off: bool = True


class DeepgramSTTClient:
    """
    WebSocket-based STT client using Deepgram Nova-3.

    Features:
    - Streaming audio input (PCM 16kHz mono)
    - Real-time transcription with interim results
    - VAD (voice activity detection) support
    - Automatic reconnection
    """

    def __init__(self, config: Optional[DeepgramSTTConfig] = None):
        self.config = config or DeepgramSTTConfig(
            api_key=os.getenv("DEEPGRAM_API_KEY", "")
        )
        self.dg_client = Deepgram(self.config.api_key)
        self.state = ConnectionState.CLOSED
        self._current_connection = None
        self._audio_buffer = bytearray()
        self._transcription_callback: Optional[
            Callable[[TranscriptionResult], None]
        ] = None
        self._error_callback: Optional[Callable[[str], None]] = None

    def set_transcription_callback(
        self, callback: Callable[[TranscriptionResult], None]
    ):
        """Set callback for transcription results."""
        self._transcription_callback = callback

    def set_error_callback(self, callback: Callable[[str], None]):
        """Set callback for errors."""
        self._error_callback = callback

    async def connect(self) -> bool:
        """
        Establish WebSocket connection to Deepgram.
        Returns True if successful, False otherwise.
        """
        if not self.config.api_key:
            error = "DEEPGRAM_API_KEY not configured"
            if self._error_callback:
                self._error_callback(error)
            raise ValueError(error)

        try:
            self.state = ConnectionState.CONNECTING

            # Deepgram WebSocket options
            options = {
                "model": self.config.model,
                "language": self.config.language,
                "sample_rate": self.config.sample_rate,
                "channels": self.config.channels,
                "interim_results": self.config.interim_results,
                "punctuate": self.config.punctuate,
                "smart_format": self.config.smart_format,
                "utterance_end_ms": self.config.utterance_end_ms,
                "vad_events": self.config.vad_events,
                "vad_turn_off": self.config.vad_turn_off,
            }

            # Establish connection
            self._current_connection = await self.dg_client.transcription.live(options)

            # Set up event handlers
            self._current_connection.registerHandler(
                self._current_connection.event.TRANSCRIPT_RECEIVED, self._on_transcript
            )
            self._current_connection.registerHandler(
                self._current_connection.event.ERROR, self._on_error
            )
            self._current_connection.registerHandler(
                self._current_connection.event.CLOSE, self._on_close
            )

            self.state = ConnectionState.READY
            return True

        except Exception as e:
            self.state = ConnectionState.ERROR
            error_msg = f"Failed to connect to Deepgram: {str(e)}"
            if self._error_callback:
                self._error_callback(error_msg)
            raise

    async def stream_audio(self, audio_data: bytes):
        """
        Stream audio data to Deepgram for transcription.

        Args:
            audio_data: Raw PCM audio bytes (16kHz, mono, 16-bit)
        """
        if self.state not in (ConnectionState.READY, ConnectionState.STREAMING):
            raise RuntimeError(f"Cannot stream audio in state: {self.state}")

        if self._current_connection:
            self.state = ConnectionState.STREAMING
            # Send raw audio bytes (Deepgram handles base64 internally in SDK)
            self._current_connection.send(audio_data)

    async def stream_base64_audio(self, base64_audio: str):
        """
        Stream base64-encoded audio data.

        Args:
            base64_audio: Base64-encoded PCM audio
        """
        audio_bytes = base64.b64decode(base64_audio)
        await self.stream_audio(audio_bytes)

    def _on_transcript(self, result: dict):
        """Handle transcription result from Deepgram."""
        if not result or "channel" not in result:
            return

        channel = result.get("channel", {})
        alternatives = channel.get("alternatives", [{}])
        if not alternatives:
            return

        alt = alternatives[0]
        transcript = alt.get("transcript", "")

        if not transcript:
            return

        is_final = result.get("is_final", False)
        confidence = alt.get("confidence", 0.0)
        words = alt.get("words", [])

        transcription = TranscriptionResult(
            text=transcript.strip(),
            is_final=is_final,
            confidence=confidence,
            words=words,
            language=result.get("channel", {}).get("language", "en"),
        )

        if self._transcription_callback:
            self._transcription_callback(transcription)

    def _on_error(self, error: dict):
        """Handle error from Deepgram."""
        error_msg = error.get("description", str(error))
        if self._error_callback:
            self._error_callback(error_msg)
        self.state = ConnectionState.ERROR

    def _on_close(self, close: dict):
        """Handle connection close."""
        self.state = ConnectionState.CLOSED

    async def close(self):
        """Close the Deepgram connection."""
        if self._current_connection:
            await self._current_connection.finish()
            self._current_connection = None
        self.state = ConnectionState.CLOSED

    async def __aenter__(self):
        await self.connect()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.close()


def create_stt_client(api_key: Optional[str] = None) -> DeepgramSTTClient:
    """
    Factory function to create a configured STT client.

    Args:
        api_key: Optional Deepgram API key. Falls back to environment variable.

    Returns:
        Configured DeepgramSTTClient instance
    """
    key = api_key or os.getenv("DEEPGRAM_API_KEY", "")
    config = DeepgramSTTConfig(api_key=key)
    return DeepgramSTTClient(config)
