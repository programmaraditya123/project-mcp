"""Executes user-authenticated external MCP tools via fastify-backend callback."""
from __future__ import annotations

import time
from typing import Any
import httpx

from app.schemas.chat import ToolExecutionRecord
from app.schemas.mcp import ExternalMcpTool


async def execute_external_mcp_tool(
    *,
    client: httpx.AsyncClient,
    callback_url: str | None,
    internal_secret: str,
    user_id: str,
    request_id: str,
    spec: ExternalMcpTool,
    call_id: str,
    arguments: dict[str, Any],
) -> ToolExecutionRecord:
    """Invoke fastify-backend internal MCP executor and return a timed audit record."""
    how_it_works = f'Authenticated MCP tool "{spec.tool_name}" on server "{spec.server_name}".'
    if not callback_url:
        return ToolExecutionRecord(
            call_id=call_id, name=spec.tool_name, description=spec.description,
            how_it_works=how_it_works, arguments=arguments,
            result={"error": "External MCP callback URL is not configured"}, status="error", latency_ms=0,
        )

    started = time.perf_counter()
    try:
        resp = await client.post(
            callback_url,
            headers={"x-internal-secret": internal_secret, "x-request-id": request_id, "content-type": "application/json"},
            json={"user_id": user_id, "server_id": spec.server_id, "tool_name": spec.tool_name, "arguments": arguments},
            timeout=20.0,
        )
        elapsed = int((time.perf_counter() - started) * 1000)
        if resp.status_code != 200:
            return ToolExecutionRecord(
                call_id=call_id, name=spec.tool_name, description=spec.description,
                how_it_works=how_it_works, arguments=arguments,
                result={"error": resp.text[:300]}, status="error", latency_ms=elapsed,
            )
        payload = resp.json()
        return ToolExecutionRecord(
            call_id=call_id,
            name=spec.tool_name,
            description=spec.description,
            how_it_works=str(payload.get("howItWorks") or how_it_works),
            arguments=arguments,
            result=payload.get("result"),
            status="ok",
            latency_ms=int(payload.get("latencyMs", elapsed)),
        )
    except httpx.HTTPError as exc:
        elapsed = int((time.perf_counter() - started) * 1000)
        return ToolExecutionRecord(
            call_id=call_id, name=spec.tool_name, description=spec.description,
            how_it_works=how_it_works, arguments=arguments,
            result={"error": f"MCP callback failed: {exc}"}, status="error", latency_ms=elapsed,
        )
