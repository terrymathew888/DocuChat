from io import BytesIO
from typing import TypedDict

from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader


class PageText(TypedDict):
    text: str
    metadata: dict[str, int | str]


class TextChunk(TypedDict):
    text: str
    metadata: dict[str, int | str]


def extract_text_from_pdf(file_bytes: bytes, filename: str = "uploaded.pdf") -> list[PageText]:
    reader = PdfReader(BytesIO(file_bytes))
    pages: list[PageText] = []

    for index, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if text.strip():
            pages.append(
                {
                    "text": text,
                    "metadata": {
                        "page": index,
                        "filename": filename,
                    },
                }
            )

    return pages


def chunk_text(pages: list[PageText]) -> list[TextChunk]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
    )
    chunks: list[TextChunk] = []

    for page in pages:
        page_chunks = splitter.split_text(page["text"])
        for chunk_index, text in enumerate(page_chunks):
            chunks.append(
                {
                    "text": text,
                    "metadata": {
                        **page["metadata"],
                        "chunk_index": chunk_index,
                    },
                }
            )

    return chunks
