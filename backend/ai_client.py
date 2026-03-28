"""
Ollama Cloud Client Configuration

Provides an Ollama client for Ollama Cloud.

Usage:
    from ai_client import get_client

    client = get_client()
    response = client.chat(
        model="qwen3-coder-next",
        messages=[{"role": "user", "content": "Hello"}]
    )
"""

import os
from ollama import Client

# Ollama Cloud configuration
OLLAMA_API_KEY = os.getenv("OLLAMA_API_KEY", "")
OLLAMA_BASE_URL = "https://ollama.com"

# Default model (available on cloud)
DEFAULT_MODEL = "qwen3-coder-next"

# Model configurations for different tasks
MODELS = {
    "general": "qwen3-coder-next",
    "code": "qwen3-coder-next",
    "balanced": "ministral-3",
}


def get_client() -> Client:
    """
    Get configured Ollama Cloud client.

    Returns:
        Ollama client configured for Ollama Cloud

    Note:
        Ollama Cloud requires an API key from https://ollama.com/settings/keys
        Set OLLAMA_API_KEY environment variable with your key.
    """
    headers = {}
    if OLLAMA_API_KEY:
        headers["Authorization"] = f"Bearer {OLLAMA_API_KEY}"

    return Client(host=OLLAMA_BASE_URL, headers=headers)


def get_model(task_type: str = "general") -> str:
    """
    Get appropriate model for task type.

    Args:
        task_type: One of "general", "code", "balanced"

    Returns:
        Model name string
    """
    return MODELS.get(task_type, DEFAULT_MODEL)
