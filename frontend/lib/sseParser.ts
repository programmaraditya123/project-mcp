import type { SseFrame } from "@/types/chat.types";

/** Parse a single raw SSE event block into an event name and JSON payload. */
function parseSseBlock(block: string): SseFrame | null {
  const lines = block.split(/\r?\n/);
  let eventName = "message";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }
  if (dataLines.length === 0) return null;

  try {
    const parsed = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
    return { event: eventName, data: parsed };
  } catch {
    return null;
  }
}

/** Stream and decode Server-Sent Events from a Fetch ReadableStream. */
export async function readSseStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (frame: SseFrame) => void,
  signal?: AbortSignal
): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (!signal?.aborted) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? "";
      for (const block of blocks) {
        const frame = parseSseBlock(block);
        if (frame) onEvent(frame);
      }
    }
    if (buffer.trim()) {
      const trailing = parseSseBlock(buffer);
      if (trailing) onEvent(trailing);
    }
  } finally {
    reader.releaseLock();
  }
}
