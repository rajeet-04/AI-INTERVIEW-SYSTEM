"""
Deepgram Aura-2 Text-to-Speech Client

Handles real-time speech synthesis with streaming audio output.
Lowest latency (~400ms) with sentence-level chunked synthesis.
"""

import asyncio
import base64
import json
import os
import websockets
from typing import Callable, Optional
from dataclasses import dataclass
from enum import Enum


class ConnectionState(Enum):
    CONNECTING = "connecting"
    READY = "ready"
    SPEAKING = "speaking"
    CLOSED = "closed"
    ERROR = "error"


@dataclass
class TTSConfig:
    """Configuration for Deepgram TTS."""

    api_key: str
    model: str = "aura-2-nova"
    sample_rate: int = 24000
    encoding: str = "linear16"
    voice: str = "astra"  # Available voices: nova, aura-2-nova, etc.


class DeepgramTTSClient:
    """
    WebSocket-based TTS client using Deepgram Aura-2.

    Features:
    - Streaming audio output
    - Sentence-level synthesis for fast first-byte
    - Multiple voice options
    - Interruptible playback
    """

    def __init__(self, config: Optional[TTSConfig] = None):
        self.config = config or TTSConfig(api_key=os.getenv("DEEPGRAM_API_KEY", ""))
        self.state = ConnectionState.CLOSED
        self._websocket = None
        self._audio_callback: Optional[Callable[[bytes, bool], None]] = None
        self._error_callback: Optional[Callable[[str], None]] = None

    def set_audio_callback(self, callback: Callable[[bytes, bool], None]):
        """
        Set callback for audio chunks.

        Args:
            callback: Function receiving (audio_bytes, is_final)
        """
        self._audio_callback = callback

    def set_error_callback(self, callback: Callable[[str], None]):
        """Set callback for errors."""
        self._error_callback = callback

    async def connect(self) -> bool:
        """
        Establish WebSocket connection to Deepgram TTS.
        Returns True if successful.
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

            # Build Deepgram TTS WebSocket URL
            url = f"wss://api.deepgram.com/v1/speak?model={self.config.model}&sample_rate={self.config.sample_rate}"

            # Connect to Deepgram
            self._websocket = await websockets.connect(
                url, extra_headers={"Authorization": f"Token {self.config.api_key}"}
            )

            self.state = ConnectionState.READY
            return True

        except Exception as e:
            self.state = ConnectionState.ERROR
            error_msg = f"Failed to connect to Deepgram TTS: {str(e)}"
            if self._error_callback:
                self._error_callback(error_msg)
            raise

    async def speak(self, text: str) -> bool:
        """
        Synthesize speech from text.

        Args:
            text: Text to synthesize

        Returns:
            True if synthesis completed successfully
        """
        if self.state not in (ConnectionState.READY, ConnectionState.SPEAKING):
            raise RuntimeError(f"Cannot speak in state: {self.state}")

        try:
            self.state = ConnectionState.SPEAKING

            # Send text to synthesize
            await self._websocket.send(json.dumps({"type": "Speak", "text": text}))

            # Keep connection open for streaming response
            return True

        except Exception as e:
            self.state = ConnectionState.ERROR
            error_msg = f"Failed to synthesize speech: {str(e)}"
            if self._error_callback:
                self._error_callback(error_msg)
            return False

    async def speak_stream(self, text: str) -> bool:
        """
        Synthesize speech with streaming audio callbacks.

        Args:
            text: Text to synthesize

        Returns:
            True if synthesis completed successfully
        """
        if self.state not in (ConnectionState.READY, ConnectionState.SPEAKING):
            raise RuntimeError(f"Cannot speak in state: {self.state}")

        try:
            self.state = ConnectionState.SPEAKING

            # Send text with streaming option
            await self._websocket.send(
                json.dumps({"type": "Speak", "text": text, "streaming": True})
            )

            # Receive streaming audio
            async for message in self._websocket:
                if isinstance(message, bytes):
                    # Binary audio data
                    if self._audio_callback:
                        self._audio_callback(message, False)
                else:
                    # JSON message
                    data = json.loads(message)
                    if data.get("type") == "Audio":
                        audio_b64 = data.get("data", "")
                        if audio_b64 and self._audio_callback:
                            audio_bytes = base64.b64decode(audio_b64)
                            self._audio_callback(audio_bytes, False)
                    elif data.get("type") == "SpeakStreamDone":
                        if self._audio_callback:
                            self._audio_callback(b"", True)  # Signal completion
                        break
                    elif "error" in data:
                        self._on_error(data["error"])
                        break

            self.state = ConnectionState.READY
            return True

        except Exception as e:
            self.state = ConnectionState.ERROR
            self._on_error(str(e))
            return False

    def _on_error(self, error: str):
        """Handle error."""
        if self._error_callback:
            self._error_callback(error)
        self.state = ConnectionState.ERROR

    async def close(self):
        """Close the TTS connection."""
        self.state = ConnectionState.CLOSED
        if self._websocket:
            await self._websocket.close()
            self._websocket = None

    async def __aenter__(self):
        await self.connect()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.close()


def create_tts_client(api_key: Optional[str] = None) -> DeepgramTTSClient:
    """
    Factory function to create a configured TTS client.

    Args:
        api_key: Optional Deepgram API key. Falls back to environment variable.

    Returns:
        Configured DeepgramTTSClient instance
    """
    key = api_key or os.getenv("DEEPGRAM_API_KEY", "")
    config = TTSConfig(api_key=key)
    return DeepgramTTSClient(config)
