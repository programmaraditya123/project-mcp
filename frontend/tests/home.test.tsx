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
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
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

  it("sends a prompt from the composer and starts a conversation", async () => {
    await act(async () => { renderWithAuth(); });

    const input = screen.getByLabelText(/message tokenlessai/i) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Explain MCP authentication" } });
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(screen.getAllByText("Explain MCP authentication").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/thanks for your message/i)).toBeTruthy();
  });

  it("resets back to the greeting when clicking New chat", async () => {
    await act(async () => { renderWithAuth(); });

    fireEvent.click(screen.getByRole("button", { name: /plan an mcp workflow/i }));
    expect(screen.getByText(/thanks for your message/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(screen.getByRole("heading", { level: 1, name: /how can i help you today/i })).toBeTruthy();
  });
});
