"""Internal FastAPI routes for Krutrim chat streaming, model switching, MCP tools, and logs."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse

from app.core.security import verify_internal_secret
from app.schemas.chat import ChatStreamRequest, ModelCatalogResponse, ModelSelectRequest, ToolDescriptorResponse
from app.schemas.logs import UserChatLogsResponse

router = APIRouter(prefix="/internal/v1", tags=["ai-orchestration"], dependencies=[Depends(verify_internal_secret)])


@router.get("/models", response_model=ModelCatalogResponse)
async def list_models(request: Request) -> ModelCatalogResponse:
    """Return active AI provider/model and selectable catalog."""
    return request.app.state.models.get_catalog()


@router.post("/models/select", response_model=ModelCatalogResponse)
async def select_model(body: ModelSelectRequest, request: Request) -> ModelCatalogResponse:
    """Switch active provider/model dynamically without redeploying."""
    try:
        return request.app.state.models.select_model(body.provider, body.model)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={"error": "INVALID_MODEL", "message": str(exc)}) from exc


@router.get("/tools", response_model=list[ToolDescriptorResponse])
async def list_tools(request: Request) -> list[ToolDescriptorResponse]:
    """Return registered Python MCP tools and how each works."""
    return request.app.state.tools.list_tools()


@router.post("/chat/stream")
async def stream_chat(body: ChatStreamRequest, request: Request) -> StreamingResponse:
    """Stream AI tokens and MCP tool events over Server-Sent Events."""
    orchestrator = request.app.state.orchestrator
    return StreamingResponse(
        orchestrator.stream_turn(body),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/logs/{user_id}", response_model=UserChatLogsResponse)
async def get_user_logs(user_id: str, request: Request, limit: int = 25) -> UserChatLogsResponse:
    """Return per-user Cassandra/Astra chat Q&A and tool execution logs."""
    bounded = max(1, min(limit, 100))
    return await request.app.state.chat_logger.list_user_logs(user_id, bounded)
