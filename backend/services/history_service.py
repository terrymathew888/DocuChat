import json
from datetime import UTC, datetime
from pathlib import Path


BACKEND_PATH = Path(__file__).resolve().parents[1]
HISTORY_PATH = BACKEND_PATH / "chat_history"


def _history_file(doc_id: str) -> Path:
    HISTORY_PATH.mkdir(parents=True, exist_ok=True)
    return HISTORY_PATH / f"{doc_id}.json"


def load_history(doc_id: str) -> list[dict]:
    path = _history_file(doc_id)
    if not path.exists():
        return []

    return json.loads(path.read_text(encoding="utf-8"))


def save_history(doc_id: str, messages: list[dict]) -> None:
    _history_file(doc_id).write_text(
        json.dumps(messages, indent=2),
        encoding="utf-8",
    )


def append_exchange(
    doc_id: str,
    query: str,
    answer: str,
    sources: list[dict],
    response_time_ms: int | None = None,
) -> None:
    messages = load_history(doc_id)
    timestamp = datetime.now(UTC).isoformat()
    messages.extend(
        [
            {
                "role": "user",
                "content": query,
                "created_at": timestamp,
            },
            {
                "role": "assistant",
                "content": answer,
                "sources": sources,
                "responseTimeMs": response_time_ms,
                "created_at": timestamp,
            },
        ]
    )
    save_history(doc_id, messages)


def clear_history(doc_id: str) -> None:
    save_history(doc_id, [])


def delete_history(doc_id: str) -> None:
    path = _history_file(doc_id)
    if path.exists():
        path.unlink()
