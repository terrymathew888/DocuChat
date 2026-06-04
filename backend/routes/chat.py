import json
import time
from collections.abc import Iterator
from typing import Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from services.chat_service import get_source_citations, stream_response
from services.embedding_service import retrieve_relevant_chunks
from services.history_service import append_exchange


router = APIRouter()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    query: str = Field(min_length=1)
    doc_id: str = Field(min_length=1)
    model: str | None = Field(default=None, min_length=1, max_length=80)
    response_style: str | None = Field(default="balanced", pattern="^(balanced|concise|detailed)$")
    source_count: int = Field(default=3, ge=1, le=8)
    strict_mode: bool = False
    chat_history: list[ChatMessage] = Field(default_factory=list)


@router.post("/chat")
async def chat(request: ChatRequest) -> StreamingResponse:
    normalized_query = request.query.strip().lower()
    casual_queries = {
        "hello",
        "hi",
        "hey",
        "thanks",
        "thank you",
        "good morning",
        "good afternoon",
        "good evening",
    }

    if normalized_query in casual_queries:
        def casual_stream() -> Iterator[str]:
            started_at = time.perf_counter()
            answer = "Hello. Ask me anything about the selected PDF and I will cite the source pages."
            yield f"data: {answer}\n\n"
            response_time_ms = round((time.perf_counter() - started_at) * 1000)
            append_exchange(request.doc_id, request.query, answer, [], response_time_ms)
            yield f"data: {json.dumps({'sources': [], 'responseTimeMs': response_time_ms})}\n\n"

        return StreamingResponse(casual_stream(), media_type="text/event-stream")

    try:
        context_chunks = retrieve_relevant_chunks(request.query, request.doc_id, request.source_count)
    except Exception as error:
        raise HTTPException(
            status_code=404,
            detail=f"Could not retrieve document context: {error}",
        ) from error

    citations = get_source_citations(context_chunks)
    chat_history = [message.model_dump() for message in request.chat_history]

    def event_stream() -> Iterator[str]:
        answer_parts: list[str] = []
        started_at = time.perf_counter()

        try:
            for token in stream_response(
                request.query,
                request.doc_id,
                chat_history,
                context_chunks,
                request.model,
                request.response_style,
                request.strict_mode,
            ):
                answer_parts.append(token)
                yield f"data: {token}\n\n"

            response_time_ms = round((time.perf_counter() - started_at) * 1000)
            append_exchange(
                request.doc_id,
                request.query,
                "".join(answer_parts),
                citations,
                response_time_ms,
            )
            yield f"data: {json.dumps({'sources': citations, 'responseTimeMs': response_time_ms})}\n\n"
        except Exception as error:
            payload = json.dumps({"error": str(error)})
            yield f"data: {payload}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
