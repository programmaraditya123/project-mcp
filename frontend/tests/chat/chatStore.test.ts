import { describe, expect, it } from "vitest";
import { readSseStream } from "../../lib/sseParser";
import { useChatStore } from "../../stores/chatStore";
import type { SseFrame } from "../../types/chat.types";

describe("chatStore and SSE parser", () => {
  it("tracks model switches, token appends, and MCP tool execution traces", () => {
    useChatStore.getState().resetConversation();
    useChatStore.getState().setSelection("krutrim", "gemma-4-31b-it");
    expect(useChatStore.getState().selectedModel).toBe("gemma-4-31b-it");

    useChatStore.getState().startTurn(
      { id: "u-1", role: "user", content: "2+2?" },
      { id: "a-1", role: "assistant", content: "", isStreaming: true, toolTraces: [] }
    );
    useChatStore.getState().upsertToolTrace("a-1", {
      call_id: "c-1",
      name: "calculate_math",
      arguments: { expression: "2+2" },
      status: "running",
    });
    useChatStore.getState().upsertToolTrace("a-1", {
      call_id: "c-1",
      name: "calculate_math",
      how_it_works: "AST math",
      arguments: { expression: "2+2" },
      result: { result: 4 },
      status: "ok",
      latency_ms: 2,
    });
    useChatStore.getState().appendToken("a-1", "Answer is 4.");
    useChatStore.getState().finishTurn("a-1", "krutrim", "gemma-4-31b-it");

    const assistant = useChatStore.getState().messages[1];
    expect(assistant.content).toBe("Answer is 4.");
    expect(assistant.toolTraces?.[0].status).toBe("ok");
    expect(assistant.toolTraces?.[0].latency_ms).toBe(2);
  });

  it("decodes chunked Server-Sent Event frames cleanly", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(encoder.encode('event: token\ndata: {"del'));
        c.enqueue(encoder.encode('ta":"Hi"}\n\nevent: done\ndata: {"model":"gpt-oss-120b"}\n\n'));
        c.close();
      },
    });
    const frames: SseFrame[] = [];
    await readSseStream(stream, (frame) => frames.push(frame));
    expect(frames).toEqual([
      { event: "token", data: { delta: "Hi" } },
      { event: "done", data: { model: "gpt-oss-120b" } },
    ]);
  });
});
