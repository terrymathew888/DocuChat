import json
import shutil
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import quote

from fastapi import UploadFile


BACKEND_PATH = Path(__file__).resolve().parents[1]
UPLOADS_PATH = BACKEND_PATH / "uploads"
REGISTRY_PATH = BACKEND_PATH / "documents.json"


def _safe_filename(filename: str) -> str:
    safe = Path(filename).name.strip()
    return safe or "uploaded.pdf"


def load_documents() -> list[dict]:
    if not REGISTRY_PATH.exists():
        return []

    documents = json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))
    return sorted(
        documents,
        key=lambda document: document.get("last_opened_at") or document.get("uploaded_at") or "",
        reverse=True,
    )


def save_documents(documents: list[dict]) -> None:
    REGISTRY_PATH.write_text(
        json.dumps(documents, indent=2),
        encoding="utf-8",
    )


def document_upload_path(doc_id: str) -> Path:
    return UPLOADS_PATH / doc_id


def save_uploaded_files(files: list[tuple[UploadFile, bytes]], doc_id: str) -> list[dict[str, int | str]]:
    destination = document_upload_path(doc_id)
    destination.mkdir(parents=True, exist_ok=True)
    saved_files: list[dict[str, int | str]] = []

    for file, file_bytes in files:
        filename = _safe_filename(file.filename or "uploaded.pdf")
        file_path = destination / filename
        file_path.write_bytes(file_bytes)
        saved_files.append(
            {
                "filename": filename,
                "size": len(file_bytes),
                "preview_url": f"/documents/{doc_id}/files/{quote(filename)}",
            }
        )

    return saved_files


def register_document(doc_id: str, files: list[dict[str, int | str]], chunks_stored: int) -> dict:
    documents = load_documents()
    document = {
        "doc_id": doc_id,
        "title": files[0]["filename"] if files else "Untitled document",
        "files": files,
        "chunks_stored": chunks_stored,
        "uploaded_at": datetime.now(UTC).isoformat(),
        "last_opened_at": datetime.now(UTC).isoformat(),
    }
    documents.insert(0, document)
    save_documents(documents)
    return document


def get_document(doc_id: str) -> dict | None:
    return next((document for document in load_documents() if document["doc_id"] == doc_id), None)


def get_saved_file_path(doc_id: str, filename: str) -> Path | None:
    document = get_document(doc_id)
    if not document:
        return None

    safe_name = _safe_filename(filename)
    known_filenames = {file["filename"] for file in document.get("files", [])}
    if safe_name not in known_filenames:
        return None

    file_path = document_upload_path(doc_id) / safe_name
    return file_path if file_path.exists() else None


def delete_document_record(doc_id: str) -> bool:
    documents = load_documents()
    next_documents = [document for document in documents if document["doc_id"] != doc_id]
    if len(next_documents) == len(documents):
        return False

    save_documents(next_documents)
    upload_path = document_upload_path(doc_id)
    if upload_path.exists():
        shutil.rmtree(upload_path)

    return True


def update_document_title(doc_id: str, title: str) -> dict | None:
    documents = load_documents()
    normalized_title = title.strip()

    if not normalized_title:
        return None

    for document in documents:
        if document["doc_id"] == doc_id:
            document["title"] = normalized_title
            save_documents(documents)
            return document

    return None


def touch_document(doc_id: str) -> dict | None:
    documents = load_documents()

    for document in documents:
        if document["doc_id"] == doc_id:
            document["last_opened_at"] = datetime.now(UTC).isoformat()
            save_documents(documents)
            return document

    return None
