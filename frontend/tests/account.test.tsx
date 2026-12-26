// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider } from "../hooks/useAuth";
import ProfilePage from "../app/profile/page";
import SettingsPage from "../app/settings/page";
import type { AuthSessionResponse } from "../types/auth";

const mockSession: AuthSessionResponse = {
  accessToken: "token-1",
  expiresIn: 900,
  refreshAfter: 300,
  refreshedAt: "2026-12-26T12:00:00.000Z",
  user: {
    id: "u-1",
    username: "aditya_dev",
    email: "aditya@tokenlessai.vidorahub.in",
    displayName: "Aditya",
    avatarUrl: null,
    phoneNumber: null,
    phoneCountryCode: null,
    phoneVerifiedAt: null,
    voiceEnabled: false,
    voiceProfileId: null,
    primaryAuthMethod: "google",
    createdAt: "2026-12-26T12:00:00.000Z",
    updatedAt: "2026-12-26T12:00:00.000Z",
  },
};

describe("Profile & Settings pages", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(mockSession), { status: 200 })));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("displays username and extensible profile fields on /profile", async () => {
    await act(async () => { render(<AuthProvider><ProfilePage /></AuthProvider>); });

    expect(screen.getByRole("heading", { level: 1, name: /^profile$/i })).toBeTruthy();
    expect(screen.getAllByText(/@aditya_dev/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/additional profile fields/i)).toBeTruthy();
    expect(screen.getByText(/^bio$/i)).toBeTruthy();
  });

  it("toggles permissions and displays Add tools section on /settings", async () => {
    await act(async () => { render(<AuthProvider><SettingsPage /></AuthProvider>); });

    const toggle = screen.getByRole("switch", { name: /allow mcp tool execution/i });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("heading", { name: /add tools/i })).toBeTruthy();
  });
});
