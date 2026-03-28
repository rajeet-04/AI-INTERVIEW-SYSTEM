"""
Deepgram Nova-3 WebSocket STT Client

Handles real-time speech-to-text with streaming audio input.
Lowest latency (~298ms) with sentence-level interim results.

Uses websockets directly for Python 3.7 compatibility.
"""

import asyncio
import base64
import json
import os
import websockets
from typing import Callable, Optional
from dataclasses import dataclass, field
from enum import Enum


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
    - Uses websockets directly for Python 3.7 compatibility
    """

    def __init__(self, config: Optional[DeepgramSTTConfig] = None):
        self.config = config or DeepgramSTTConfig(
            api_key=os.getenv("DEEPGRAM_API_KEY", "")
        )
        self.state = ConnectionState.CLOSED
        self._websocket = None
        self._receive_task = None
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
        if (
            not self.config.api_key
            or self.config.api_key == "your_deepgram_api_key_here"
        ):
            error = "DEEPGRAM_API_KEY not configured"
            if self._error_callback:
                self._error_callback(error)
            raise ValueError(error)

        try:
            self.state = ConnectionState.CONNECTING

            # Build Deepgram WebSocket URL with query params
            params = {
                "model": self.config.model,
                "language": self.config.language,
                "sample_rate": str(self.config.sample_rate),
                "channels": str(self.config.channels),
                "interim_results": str(self.config.interim_results).lower(),
                "punctuate": str(self.config.punctuate).lower(),
                "smart_format": str(self.config.smart_format).lower(),
                "utterance_end_ms": str(self.config.utterance_end_ms),
                "vad_events": str(self.config.vad_events).lower(),
                "vad_turn_off": str(self.config.vad_turn_off).lower(),
            }

            query_string = "&".join(f"{k}={v}" for k, v in params.items())
            url = f"wss://api.deepgram.com/v1/listen?{query_string}"

            # Connect to Deepgram
            self._websocket = await websockets.connect(
                url, extra_headers={"Authorization": f"Token {self.config.api_key}"}
            )

            self.state = ConnectionState.READY

            # Start receiving messages
            self._receive_task = asyncio.create_task(self._receive_loop())

            return True

        except Exception as e:
            self.state = ConnectionState.ERROR
            error_msg = f"Failed to connect to Deepgram: {str(e)}"
            if self._error_callback:
                self._error_callback(error_msg)
            raise

    async def _receive_loop(self):
        """Receive and process messages from Deepgram."""
        try:
            async for message in self._websocket:
                try:
                    data = json.loads(message)

                    # Check for error
                    if "error" in data:
                        self._on_error(data["error"])
                        continue

                    # Process transcription
                    if "channel" in data:
                        self._on_transcript(data)

                except json.JSONDecodeError:
                    # Ignore non-JSON messages (like keepalive pings)
                    pass

        except websockets.exceptions.ConnectionClosed:
            self.state = ConnectionState.CLOSED
        except Exception as e:
            self._on_error(str(e))
            self.state = ConnectionState.ERROR

    async def stream_audio(self, audio_data: bytes):
        """
        Stream audio data to Deepgram for transcription.

        Args:
            audio_data: Raw PCM audio bytes (16kHz, mono, 16-bit)
        """
        if self.state not in (ConnectionState.READY, ConnectionState.STREAMING):
            raise RuntimeError(f"Cannot stream audio in state: {self.state}")

        if self._websocket:
            self.state = ConnectionState.STREAMING
            # Send binary audio data - Deepgram expects base64-encoded audio
            b64_audio = base64.b64encode(audio_data).decode("utf-8")
            await self._websocket.send(
                json.dumps({"type": "binary", "data": b64_audio})
            )

    async def stream_base64_audio(self, base64_audio: str):
        """
        Stream base64-encoded audio data.

        Args:
            base64_audio: Base64-encoded PCM audio
        """
        if self.state not in (ConnectionState.READY, ConnectionState.STREAMING):
            raise RuntimeError(f"Cannot stream audio in state: {self.state}")

        if self._websocket:
            self.state = ConnectionState.STREAMING
            await self._websocket.send(
                json.dumps({"type": "binary", "data": base64_audio})
            )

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
            language=channel.get("language", "en"),
        )

        if self._transcription_callback:
            self._transcription_callback(transcription)

    def _on_error(self, error: str):
        """Handle error from Deepgram."""
        if self._error_callback:
            self._error_callback(error)
        self.state = ConnectionState.ERROR

    async def close(self):
        """Close the Deepgram connection."""
        self.state = ConnectionState.CLOSED

        if self._receive_task:
            self._receive_task.cancel()
            try:
                await self._receive_task
            except asyncio.CancelledError:
                pass

        if self._websocket:
            await self._websocket.close()
            self._websocket = None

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
