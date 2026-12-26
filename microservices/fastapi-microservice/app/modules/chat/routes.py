"""Internal HTTP routes for Cassandra-backed chat conversations."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.core.security import verify_internal_secret
from app.modules.chat.schemas import (
    ChatHistoryResponse,
    ChatMessageRecord,
    ChatSendRequest,
    ChatSendResponse,
    ConversationSummary,
)
from app.modules.chat.service import ChatService

router = APIRouter(
    prefix="/internal/v1/chat",
    tags=["chat"],
    dependencies=[Depends(verify_internal_secret)],
)


def _get_service(request: Request) -> ChatService:
    return ChatService(
        settings=request.app.state.settings,
        store=request.app.state.chat_store,
        llm=request.app.state.llm_adapter,
        registry=request.app.state.tool_registry,
    )


@router.post("/send", response_model=ChatSendResponse)
async def send_chat_message(payload: ChatSendRequest, request: Request) -> ChatSendResponse:
    """Route prompt through the low-token gateway, call LLM if needed, and store in Cassandra."""
    try:
        return await _get_service(request).send_message(payload)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Chat processing failed: {type(exc).__name__}",
        ) from exc


@router.get("/conversations", response_model=list[ConversationSummary])
async def list_user_conversations(
    request: Request,
    user_id: str = Query(min_length=1, max_length=128),
    limit: int = Query(default=30, ge=1, le=100),
) -> list[ConversationSummary]:
    """List recent Cassandra conversations for a user."""
    docs = await request.app.state.chat_store.list_conversations(user_id, limit=limit)
    return [ConversationSummary(**doc) for doc in docs]


@router.get("/conversations/{conversation_id}/messages", response_model=ChatHistoryResponse)
async def get_conversation_messages(
    conversation_id: str,
    request: Request,
    user_id: str = Query(min_length=1, max_length=128),
    limit: int = Query(default=50, ge=1, le=200),
) -> ChatHistoryResponse:
    """Return ordered messages for a user's conversation from Cassandra."""
    docs = await request.app.state.chat_store.list_messages(user_id, conversation_id, limit=limit)
    return ChatHistoryResponse(
        conversation_id=conversation_id,
        messages=[ChatMessageRecord(**doc) for doc in docs],
    )
