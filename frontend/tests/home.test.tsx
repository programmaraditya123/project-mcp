// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider } from "../hooks/useAuth";
import HomePage from "../app/page";

function renderWithAuth() {
  return render(
    <AuthProvider>
      <HomePage />
    </AuthProvider>,
  );
}

describe("TokenlessAI chat homepage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/v1/chat/send")) {
        return new Response(JSON.stringify({
          conversation_id: "conv-1",
          intent: "tool_action",
          skip_llm: true,
          tokens_used: 0,
          estimated_tokens_saved: 420,
          provider: "gateway-router",
          tool_invocation: { tool_id: "pdf.merge", tool_name: "Merge PDF files", kind: "mcp_tool", confidence: 0.96, required_inputs: ["files"] },
          storage_backend: "astra-cassandra",
          assistant_message: { message_id: "msg-1", content: "Detected tool action: Merge PDF files (pdf.merge).", created_at: "2026-12-27T00:00:00.000Z" },
        }), { status: 200 });
      }
      return new Response("{}", { status: 401 });
    }));
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the greeting, profile icon link, and bottom-left account menu", async () => {
    await act(async () => { renderWithAuth(); });
    expect(screen.getByRole("heading", { level: 1, name: /how can i help you today/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /sign in or open profile/i }).getAttribute("href")).toBe("/auth");
    fireEvent.click(screen.getByRole("button", { name: /open account menu/i }));
    expect(screen.getByRole("menuitem", { name: /^profile$/i }).getAttribute("href")).toBe("/profile");
    expect(screen.getByRole("menuitem", { name: /^settings$/i }).getAttribute("href")).toBe("/settings");
    expect(screen.getByRole("menuitem", { name: /add tools/i }).getAttribute("href")).toBe("/settings#tools");
  });

  it("routes Merge PDF prompt through gateway and renders token-savings badge", async () => {
    await act(async () => { renderWithAuth(); });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /merge pdf files/i })); });
    expect(screen.getByText(/tool routed: pdf\.merge/i)).toBeTruthy();
    expect(screen.getByText(/saved ~420 tokens/i)).toBeTruthy();
  });

  it("resets back to the greeting when clicking New chat", async () => {
    await act(async () => { renderWithAuth(); });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /merge pdf files/i })); });
    fireEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(screen.getByRole("heading", { level: 1, name: /how can i help you today/i })).toBeTruthy();
  });
});
