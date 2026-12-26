// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider, useAuth } from "../hooks/useAuth";
import { PhoneAuthForm } from "../components/auth/PhoneAuthForm";
import { AUTO_REFRESH_INTERVAL_MS, type AuthSessionResponse } from "../types/auth";

const mockSession: AuthSessionResponse = {
  accessToken: "jwt-token-1",
  expiresIn: 900,
  refreshAfter: 300,
  refreshedAt: "2026-12-26T12:00:00.000Z",
  user: {
    id: "u-1",
    username: "aditya",
    email: "aditya@example.com",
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

function TestConsumer() {
  const { user, accessToken } = useAuth();
  return <div>{user ? `${user.username}:${accessToken}` : "signed-out"}</div>;
}

describe("frontend auth & 5-minute auto-refresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    let count = 0;
    vi.stubGlobal("fetch", vi.fn(async () => {
      count += 1;
      return new Response(JSON.stringify({ ...mockSession, accessToken: `jwt-token-${count}` }), { status: 200 });
    }));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("refreshes the JWT automatically every 5 minutes once logged in", async () => {
    render(<AuthProvider><TestConsumer /></AuthProvider>);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByText("aditya:jwt-token-1")).toBeTruthy();

    await act(async () => { vi.advanceTimersByTime(AUTO_REFRESH_INTERVAL_MS); await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByText("aditya:jwt-token-2")).toBeTruthy();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it("renders India, United States, and Canada in phone auth selector", () => {
    render(<PhoneAuthForm username="" onVerified={vi.fn()} onError={vi.fn()} />);
    const select = screen.getByLabelText(/country/i) as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(["IN", "US", "CA"]);
    fireEvent.change(select, { target: { value: "US" } });
    expect(select.value).toBe("US");
  });
});
