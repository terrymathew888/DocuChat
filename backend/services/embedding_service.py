from pathlib import Path
from os import getenv

import chromadb
from langchain_ollama import OllamaEmbeddings

from services.pdf_service import TextChunk


CHROMA_PATH = Path(__file__).resolve().parents[1] / "chroma_db"
COLLECTION_PREFIX = "docuchat"
OLLAMA_BASE_URL = getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_EMBED_MODEL = getenv("OLLAMA_EMBED_MODEL", "nomic-embed-text")

client = chromadb.PersistentClient(path=str(CHROMA_PATH))


def _collection_name(doc_id: str) -> str:
    return f"{COLLECTION_PREFIX}_{doc_id.replace('-', '_')}"


def store_chunks(chunks: list[TextChunk], doc_id: str) -> None:
    if not chunks:
        return

    embeddings = OllamaEmbeddings(
        model=OLLAMA_EMBED_MODEL,
        base_url=OLLAMA_BASE_URL,
    )
    texts = [chunk["text"] for chunk in chunks]
    vectors = embeddings.embed_documents(texts)
    ids = [f"{doc_id}_{index}" for index in range(len(chunks))]
    metadatas = [chunk["metadata"] for chunk in chunks]

    collection = client.get_or_create_collection(name=_collection_name(doc_id))
    collection.add(
        ids=ids,
        documents=texts,
        embeddings=vectors,
        metadatas=metadatas,
    )


def retrieve_relevant_chunks(query: str, doc_id: str, k: int = 5) -> list[TextChunk]:
    embeddings = OllamaEmbeddings(
        model=OLLAMA_EMBED_MODEL,
        base_url=OLLAMA_BASE_URL,
    )
    query_vector = embeddings.embed_query(query)
    collection = client.get_collection(name=_collection_name(doc_id))
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=k,
        include=["documents", "metadatas"],
    )

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]

    return [
        {
            "text": document,
            "metadata": metadata or {},
        }
        for document, metadata in zip(documents, metadatas)
    ]


def delete_document_collection(doc_id: str) -> None:
    try:
        client.delete_collection(name=_collection_name(doc_id))
    except Exception:
        return
