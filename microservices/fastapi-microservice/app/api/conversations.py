"""Internal FastAPI routes for per-user Cassandra conversation history CRUD."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.security import verify_internal_secret
from app.schemas.conversations import (
    ConversationDetailResponse,
    ConversationMutationResponse,
    ConversationsListResponse,
    ConversationUpdateRequest,
    DeleteConversationResponse,
)

router = APIRouter(
    prefix="/internal/v1/conversations",
    tags=["conversations"],
    dependencies=[Depends(verify_internal_secret)],
)


@router.get("/{user_id}", response_model=ConversationsListResponse)
async def list_user_conversations(user_id: str, request: Request, limit: int = 50) -> ConversationsListResponse:
    """List a user's stored conversations from Astra DB / Cassandra."""
    bounded = max(1, min(limit, 100))
    return await request.app.state.conversation_store.list_conversations(user_id, bounded)


@router.get("/{user_id}/{conversation_id}", response_model=ConversationDetailResponse)
async def get_user_conversation(user_id: str, conversation_id: str, request: Request) -> ConversationDetailResponse:
    """Load one stored conversation and its ordered message timeline."""
    detail = await request.app.state.conversation_store.get_conversation(user_id, conversation_id)
    if detail is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "CONVERSATION_NOT_FOUND", "message": "Conversation not found"},
        )
    return detail


@router.patch("/{user_id}/{conversation_id}", response_model=ConversationMutationResponse)
async def update_user_conversation(
    user_id: str, conversation_id: str, body: ConversationUpdateRequest, request: Request
) -> ConversationMutationResponse:
    """Rename or pin/unpin a stored conversation."""
    store = request.app.state.conversation_store
    updated = await store.update_conversation(user_id, conversation_id, title=body.title, pinned=body.pinned)
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "CONVERSATION_NOT_FOUND", "message": "Conversation not found"},
        )
    return ConversationMutationResponse(conversation=updated, storage_backend=store.backend)


@router.delete("/{user_id}/{conversation_id}", response_model=DeleteConversationResponse)
async def delete_user_conversation(user_id: str, conversation_id: str, request: Request) -> DeleteConversationResponse:
    """Delete a conversation and its messages from Astra DB / Cassandra."""
    await request.app.state.conversation_store.delete_conversation(user_id, conversation_id)
    return DeleteConversationResponse(deleted=True, conversation_id=conversation_id)
