import json
from os import getenv
from urllib.error import URLError
from urllib.request import urlopen

from fastapi import APIRouter


router = APIRouter()


@router.get("/models")
async def list_models() -> dict[str, list[str] | str | None]:
    base_url = getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
    embed_model = getenv("OLLAMA_EMBED_MODEL", "nomic-embed-text")

    try:
        with urlopen(f"{base_url}/api/tags", timeout=3) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (OSError, URLError, json.JSONDecodeError) as error:
        return {
            "models": [],
            "default_model": getenv("OLLAMA_CHAT_MODEL", "llama3"),
            "error": f"Could not reach Ollama at {base_url}. Start Ollama and try again. {error}",
        }

    models = [
        model["name"]
        for model in payload.get("models", [])
        if model.get("name") and not model["name"].startswith(embed_model)
    ]

    return {
        "models": models,
        "default_model": getenv("OLLAMA_CHAT_MODEL", "llama3"),
        "error": None if models else "No chat models are installed in Ollama.",
    }
