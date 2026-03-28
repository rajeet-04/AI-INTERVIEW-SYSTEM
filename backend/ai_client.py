"""
Ollama Cloud Client Configuration

Provides a shared OpenAI-compatible client for Ollama Cloud (free alternative to OpenAI).

Usage:
    from ai_client import get_client

    client = get_client()
    response = client.chat.completions.create(
        model="llama3.2",
        messages=[{"role": "user", "content": "Hello"}]
    )
"""

import os
from openai import OpenAI

# Ollama Cloud configuration
OLLAMA_API_KEY = os.getenv("OLLAMA_API_KEY", "ollama")
OLLAMA_BASE_URL = "https://api.ollama.cloud/v1"

# Default model
DEFAULT_MODEL = "llama3.2"

# Model configurations
MODELS = {
    "general": "llama3.2",
    "code": "qwen2.5-coder:7b",
    "balanced": "mistral",
}


def get_client() -> OpenAI:
    """
    Get configured Ollama Cloud client.

    Returns:
        OpenAI client configured for Ollama Cloud

    Note:
        Ollama Cloud is FREE and compatible with OpenAI API format.
        Sign up at: https://cloud.ollama.ai/
    """
    return OpenAI(
        api_key=OLLAMA_API_KEY,
        base_url=OLLAMA_BASE_URL,
    )


def get_model(task_type: str = "general") -> str:
    """
    Get appropriate model for task type.

    Args:
        task_type: One of "general", "code", "balanced"

    Returns:
        Model name string
    """
    return MODELS.get(task_type, DEFAULT_MODEL)
