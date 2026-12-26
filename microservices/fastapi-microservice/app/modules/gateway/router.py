"""Zero-token deterministic intent router executed ahead of LLM calls."""
from __future__ import annotations

import re
from app.modules.gateway.registry import ToolRegistry, default_tool_registry
from app.modules.gateway.schemas import GatewayRouteResponse, ToolDescriptor, ToolInvocation

NON_WORD_RE = re.compile(r"[^a-z0-9\s]+")
ESTIMATED_LLM_OVERHEAD_TOKENS = 420


def normalize_text(text: str) -> str:
    """Lowercase and strip punctuation for deterministic keyword matching."""
    return " ".join(NON_WORD_RE.sub(" ", text.lower()).split())


def score_tool_match(normalized: str, tool: ToolDescriptor) -> float:
    """Score how strongly a user message requests a specific registered tool."""
    best = 0.0
    tokens = set(normalized.split())
    for phrase in tool.keywords:
        clean_phrase = normalize_text(phrase)
        if clean_phrase in normalized:
            return 0.96
        phrase_tokens = set(clean_phrase.split())
        if phrase_tokens and phrase_tokens.issubset(tokens):
            best = max(best, 0.88)
    return best


def route_message(
    message: str,
    attachments: list[str] | None = None,
    registry: ToolRegistry = default_tool_registry,
) -> GatewayRouteResponse:
    """Route tool commands directly with 0 LLM tokens; pass open chat to the LLM."""
    normalized = normalize_text(message)
    best_tool: ToolDescriptor | None = None
    best_score = 0.0

    for tool in registry.list_tools(only_enabled=True):
        score = score_tool_match(normalized, tool)
        if score > best_score:
            best_score = score
            best_tool = tool

    if best_tool and best_score >= 0.85:
        invocation = ToolInvocation(
            tool_id=best_tool.id,
            tool_name=best_tool.name,
            kind=best_tool.kind,
            confidence=round(best_score, 2),
            arguments={"attachments": attachments or [], "raw_prompt": message.strip()},
            required_inputs=best_tool.required_inputs,
        )
        return GatewayRouteResponse(
            intent="tool_action",
            skip_llm=True,
            estimated_tokens_saved=ESTIMATED_LLM_OVERHEAD_TOKENS,
            reason=f"Matched registered {best_tool.kind} '{best_tool.id}' directly without invoking an LLM.",
            tool_invocation=invocation,
        )

    return GatewayRouteResponse(
        intent="chat",
        skip_llm=False,
        estimated_tokens_saved=0,
        reason="No direct tool match found; forward to Krutrim LLM conversation engine.",
        tool_invocation=None,
    )
