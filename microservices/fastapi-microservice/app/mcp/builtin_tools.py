"""Deterministic built-in Python MCP tools with self-documenting explanations."""
from __future__ import annotations

import ast
from datetime import datetime, timezone
import json
import operator
from typing import Any

_OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv, ast.Mod: operator.mod, ast.Pow: operator.pow}


def _eval_ast(node: ast.AST) -> float:
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return float(node.value)
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        return -_eval_ast(node.operand)
    if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
        return float(_OPS[type(node.op)](_eval_ast(node.left), _eval_ast(node.right)))
    raise ValueError("Unsupported mathematical expression")


def tool_calculate_math(args: dict[str, Any]) -> dict[str, Any]:
    """Safely evaluate arithmetic expressions using Python AST parsing."""
    expr = str(args.get("expression", "")).strip()
    if not expr:
        raise ValueError("expression is required")
    tree = ast.parse(expr, mode="eval")
    result = _eval_ast(tree.body)
    return {"expression": expr, "result": int(result) if result.is_integer() else round(result, 8)}


def tool_get_utc_time(_args: dict[str, Any]) -> dict[str, Any]:
    """Return current UTC ISO-8601 timestamp and epoch seconds."""
    now = datetime.now(timezone.utc)
    return {"utc_iso": now.isoformat(), "unix_epoch": int(now.timestamp()), "timezone": "UTC"}


def tool_validate_json(args: dict[str, Any]) -> dict[str, Any]:
    """Validate and inspect structure of a JSON string."""
    raw = str(args.get("json_text", ""))
    parsed = json.loads(raw)
    summary: dict[str, Any] = {"valid": True, "root_type": type(parsed).__name__}
    if isinstance(parsed, dict):
        summary["keys"] = list(parsed.keys())[:25]
        summary["key_count"] = len(parsed)
    elif isinstance(parsed, list):
        summary["item_count"] = len(parsed)
    return summary


def tool_analyze_text_stats(args: dict[str, Any]) -> dict[str, Any]:
    """Count characters, words, lines, and estimated tokens in supplied text."""
    text = str(args.get("text", ""))
    words = text.split()
    return {
        "characters": len(text),
        "words": len(words),
        "lines": len(text.splitlines()) if text else 0,
        "approx_tokens": max(1, round(len(words) * 1.33)) if words else 0,
    }


BUILTIN_TOOL_SPECS: tuple[dict[str, Any], ...] = (
    {"name": "calculate_math", "description": "Evaluate exact arithmetic expressions safely.", "how_it_works": "Parses arithmetic expressions into a restricted Python AST and computes +, -, *, /, %, ** without eval().", "input_schema": {"type": "object", "properties": {"expression": {"type": "string", "description": "Math expression e.g. (42 * 8) / 2"}}, "required": ["expression"]}, "fn": tool_calculate_math},
    {"name": "get_utc_time", "description": "Get the current UTC date, ISO timestamp, and Unix epoch.", "how_it_works": "Reads server system clock in UTC via Python datetime.now(timezone.utc).", "input_schema": {"type": "object", "properties": {}, "required": []}, "fn": tool_get_utc_time},
    {"name": "validate_json", "description": "Validate JSON syntax and inspect keys or item counts.", "how_it_works": "Decodes raw JSON with json.loads and returns structural metadata without executing code.", "input_schema": {"type": "object", "properties": {"json_text": {"type": "string", "description": "JSON string to validate"}}, "required": ["json_text"]}, "fn": tool_validate_json},
    {"name": "analyze_text_stats", "description": "Measure character, word, line, and approximate token counts.", "how_it_works": "Tokenizes whitespace and newlines deterministically to estimate prompt/document size.", "input_schema": {"type": "object", "properties": {"text": {"type": "string", "description": "Text to measure"}}, "required": ["text"]}, "fn": tool_analyze_text_stats},
)
