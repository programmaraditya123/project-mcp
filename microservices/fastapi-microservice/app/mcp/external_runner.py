"""Executes user-authenticated external MCP tools via fastify-backend callback."""
from __future__ import annotations

import time
from typing import Any
import httpx

from app.schemas.chat import ToolExecutionRecord
from app.schemas.mcp import ExternalMcpTool


def _parse_error_payload(resp: httpx.Response) -> dict[str, Any]:
    try:
        data = resp.json()
        return {"error": str(data.get("message") or resp.text[:300]), "code": str(data.get("error") or "MCP_ERROR")}
    except ValueError:
        return {"error": resp.text[:300], "code": f"HTTP_{resp.status_code}"}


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
    how_it_works = f'External MCP tool "{spec.tool_name}" on server "{spec.server_name}".'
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
            timeout=32.0,
        )
        elapsed = int((time.perf_counter() - started) * 1000)
        if resp.status_code != 200:
            return ToolExecutionRecord(
                call_id=call_id, name=spec.tool_name, description=spec.description,
                how_it_works=how_it_works, arguments=arguments,
                result=_parse_error_payload(resp), status="error", latency_ms=elapsed,
            )
        payload = resp.json()
        structured = payload.get("structuredContent") or payload.get("result")
        result_value = structured if structured is not None else payload.get("resultText", payload)
        status = "error" if payload.get("isError") else "ok"
        return ToolExecutionRecord(
            call_id=call_id, name=spec.tool_name, description=spec.description,
            how_it_works=str(payload.get("howItWorks") or how_it_works),
            arguments=arguments, result=result_value, status=status, latency_ms=int(payload.get("latencyMs", elapsed)),
        )
    except httpx.HTTPError as exc:
        elapsed = int((time.perf_counter() - started) * 1000)
        return ToolExecutionRecord(
            call_id=call_id, name=spec.tool_name, description=spec.description,
            how_it_works=how_it_works, arguments=arguments,
            result={"error": f"MCP callback failed: {exc}"}, status="error", latency_ms=elapsed,
        )
