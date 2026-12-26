"""Internal HTTP routes for the low-token Chat Gateway module."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.security import verify_internal_secret
from app.modules.gateway.registry import default_tool_registry
from app.modules.gateway.router import route_message
from app.modules.gateway.schemas import GatewayRouteRequest, GatewayRouteResponse, ToolDescriptor

router = APIRouter(
    prefix="/internal/v1/gateway",
    tags=["gateway"],
    dependencies=[Depends(verify_internal_secret)],
)


@router.get("/tools", response_model=list[ToolDescriptor])
async def list_registered_tools(request: Request) -> list[ToolDescriptor]:
    """List every enabled MCP tool and future technology registered with the gateway."""
    registry = getattr(request.app.state, "tool_registry", default_tool_registry)
    return registry.list_tools(only_enabled=True)


@router.post("/tools", response_model=ToolDescriptor, status_code=status.HTTP_201_CREATED)
async def register_tool(tool: ToolDescriptor, request: Request) -> ToolDescriptor:
    """Register a new MCP tool or future technology dynamically in the gateway."""
    registry = getattr(request.app.state, "tool_registry", default_tool_registry)
    if not tool.keywords:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tool must declare at least one keyword")
    registry.register(tool)
    return tool


@router.post("/route", response_model=GatewayRouteResponse)
async def evaluate_route(
    payload: GatewayRouteRequest,
    request: Request,
) -> GatewayRouteResponse:
    """Evaluate a prompt and return a tool directive when LLM tokens can be saved."""
    registry = getattr(request.app.state, "tool_registry", default_tool_registry)
    return route_message(payload.message, payload.attachments, registry=registry)
