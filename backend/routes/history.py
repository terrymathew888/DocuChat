from fastapi import APIRouter

from services.history_service import clear_history, load_history


router = APIRouter()


@router.get("/documents/{doc_id}/messages")
async def get_messages(doc_id: str) -> dict[str, list[dict]]:
    return {"messages": load_history(doc_id)}


@router.delete("/documents/{doc_id}/messages")
async def delete_messages(doc_id: str) -> dict[str, str]:
    clear_history(doc_id)
    return {"status": "ok"}
