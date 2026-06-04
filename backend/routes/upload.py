from uuid import uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile

from services.document_service import register_document, save_uploaded_files
from services.embedding_service import store_chunks
from services.pdf_service import chunk_text, extract_text_from_pdf


router = APIRouter()


@router.post("/upload")
async def upload_files(files: list[UploadFile] = File(...)) -> dict[str, int | str]:
    doc_id = str(uuid4())
    all_chunks = []
    read_files = []

    for file in files:
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail=f"{file.filename} is not a PDF file")

        file_bytes = await file.read()
        read_files.append((file, file_bytes))
        pages = extract_text_from_pdf(file_bytes, file.filename or "uploaded.pdf")
        chunks = chunk_text(pages)
        all_chunks.extend(chunks)

    if not all_chunks:
        raise HTTPException(status_code=400, detail="No readable PDF text was found")

    try:
        store_chunks(all_chunks, doc_id)
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Embedding request failed: {error}",
        ) from error

    saved_files = save_uploaded_files(read_files, doc_id)
    register_document(doc_id, saved_files, len(all_chunks))

    return {
        "doc_id": doc_id,
        "chunks_stored": len(all_chunks),
    }
