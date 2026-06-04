from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from services.document_service import (
    delete_document_record,
    get_saved_file_path,
    load_documents,
    touch_document,
    update_document_title,
)
from services.embedding_service import delete_document_collection
from services.history_service import delete_history


router = APIRouter()


class DocumentUpdateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=120)


@router.get("/documents")
async def list_documents() -> dict[str, list[dict]]:
    return {"documents": load_documents()}


@router.patch("/documents/{doc_id}")
async def update_document(doc_id: str, request: DocumentUpdateRequest) -> dict:
    document = update_document_title(doc_id, request.title)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    return {"document": document}


@router.post("/documents/{doc_id}/open")
async def open_document(doc_id: str) -> dict:
    document = touch_document(doc_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    return {"document": document}


@router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str) -> dict[str, str]:
    deleted = delete_document_record(doc_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found")

    delete_history(doc_id)
    delete_document_collection(doc_id)
    return {"status": "ok"}


@router.get("/documents/{doc_id}/files/{filename}")
async def get_document_file(doc_id: str, filename: str) -> FileResponse:
    file_path = get_saved_file_path(doc_id, filename)
    if not file_path:
        raise HTTPException(status_code=404, detail="Document file not found")

    return FileResponse(
        file_path,
        media_type="application/pdf",
        filename=file_path.name,
        content_disposition_type="inline",
    )
