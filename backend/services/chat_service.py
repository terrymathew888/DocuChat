from os import getenv
from typing import Iterable

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_ollama import ChatOllama

from services.embedding_service import retrieve_relevant_chunks
from services.pdf_service import TextChunk


OLLAMA_BASE_URL = getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_CHAT_MODEL = getenv("OLLAMA_CHAT_MODEL", "llama3")


def build_prompt(
    query: str,
    context_chunks: list[TextChunk],
    chat_history: list[dict] | None = None,
    response_style: str | None = None,
    strict_mode: bool = False,
) -> list:
    context = "\n\n".join(
        (
            f"Source: page {chunk['metadata'].get('page')}, "
            f"{chunk['metadata'].get('filename')}\n{chunk['text']}"
        )
        for chunk in context_chunks
    )
    recent_history = (chat_history or [])[-6:]
    history_text = "\n".join(
        f"{message.get('role', 'user')}: {message.get('content', '')}"
        for message in recent_history
    )

    style_instructions = {
        "concise": "Keep the answer short and direct unless the user asks for detail.",
        "detailed": "Give a thorough answer with helpful specifics from the document.",
        "balanced": "Use a balanced amount of detail.",
    }
    style_instruction = style_instructions.get(response_style or "balanced", style_instructions["balanced"])
    strict_instruction = (
        "Strict mode is on: every factual claim must be grounded in the context, "
        "and you should cite the page for each important claim. "
        if strict_mode
        else ""
    )

    system_prompt = (
        "You are DocuChat, a careful assistant for answering questions about uploaded PDFs. "
        "Answer only from the provided context. Cite sources by page number when you use them. "
        "If the answer is not in the context, say you don't know. "
        f"{style_instruction} {strict_instruction}\n\n"
        f"Conversation history:\n{history_text or 'No previous messages.'}\n\n"
        f"Document context:\n{context}"
    )

    return [
        SystemMessage(content=system_prompt),
        HumanMessage(content=query),
    ]


def _snippet(text: str, max_length: int = 220) -> str:
    cleaned = " ".join(text.split())

    if len(cleaned) <= max_length:
        return cleaned

    return f"{cleaned[:max_length].rsplit(' ', 1)[0]}..."


def get_source_citations(context_chunks: list[TextChunk]) -> list[dict[str, int | str]]:
    citations: list[dict[str, int | str]] = []
    seen = set()

    for chunk in context_chunks:
        page = chunk["metadata"].get("page")
        filename = chunk["metadata"].get("filename")
        key = (page, filename)

        if page is None or filename is None or key in seen:
            continue

        seen.add(key)
        citations.append(
            {
                "page": page,
                "filename": filename,
                "snippet": _snippet(chunk["text"]),
            }
        )

    return citations


def stream_response(
    query: str,
    doc_id: str,
    chat_history: list[dict] | None = None,
    context_chunks: list[TextChunk] | None = None,
    model: str | None = None,
    response_style: str | None = None,
    strict_mode: bool = False,
) -> Iterable[str]:
    if context_chunks is None:
        context_chunks = retrieve_relevant_chunks(query, doc_id)

    messages = build_prompt(query, context_chunks, chat_history, response_style, strict_mode)
    llm = ChatOllama(
        model=model or OLLAMA_CHAT_MODEL,
        base_url=OLLAMA_BASE_URL,
    )

    for chunk in llm.stream(messages):
        if chunk.content:
            yield chunk.content
