"""SSE chunk parser, tool-call delta accumulator, and SSE frame serializer."""
from __future__ import annotations

import json
from typing import Any


def format_sse_event(event: str, payload: dict[str, Any]) -> str:
    """Serialize one Server-Sent Event frame."""
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


def parse_sse_data_line(raw_line: str) -> dict[str, Any] | str | None:
    """Parse one OpenAI-compatible SSE line into JSON dict, '[DONE]', or None."""
    line = raw_line.strip()
    if not line or not line.startswith("data:"):
        return None
    body = line[5:].strip()
    if body == "[DONE]":
        return "[DONE]"
    try:
        parsed = json.loads(body)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def merge_tool_call_deltas(
    pending: dict[int, dict[str, Any]],
    deltas: list[dict[str, Any]],
) -> None:
    """Accumulate streamed OpenAI delta.tool_calls fragments by tool index."""
    for item in deltas:
        idx = int(item.get("index", 0))
        entry = pending.setdefault(
            idx,
            {"id": "", "type": "function", "function": {"name": "", "arguments": ""}},
        )
        if item.get("id"):
            entry["id"] = str(item["id"])
        fn = item.get("function") or {}
        if fn.get("name"):
            entry["function"]["name"] += str(fn["name"])
        if fn.get("arguments"):
            entry["function"]["arguments"] += str(fn["arguments"])


def finalize_tool_calls(pending: dict[int, dict[str, Any]]) -> list[dict[str, Any]]:
    """Return ordered tool calls with deterministic fallback call IDs."""
    ordered: list[dict[str, Any]] = []
    for idx in sorted(pending.keys()):
        call = pending[idx]
        if not call["id"]:
            call["id"] = f"call_{idx}"
        ordered.append(call)
    return ordered


def safe_parse_tool_arguments(raw_args: str) -> dict[str, Any]:
    """Parse JSON tool arguments safely, returning empty dict on blank input."""
    if not raw_args or not raw_args.strip():
        return {}
    try:
        parsed = json.loads(raw_args)
        return parsed if isinstance(parsed, dict) else {"value": parsed}
    except json.JSONDecodeError:
        return {"raw": raw_args}
