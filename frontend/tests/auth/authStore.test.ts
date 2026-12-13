import { describe, expect, it } from "vitest";
import { useAuthStore } from "../../stores/authStore";
import { buildSuggestedUsername, USERNAME_PATTERN } from "../../types/auth.types";

describe("authStore and username helpers", () => {
  it("stores Google session in memory and clears cleanly on logout", () => {
    useAuthStore.getState().clearSession();
    useAuthStore.getState().setSession({
      accessToken: "jwt-token-123",
      needsUsername: true,
      user: {
        id: "user-1",
        email: "dev@example.com",
        username: null,
        displayName: "Aditya Dev",
        avatarUrl: null,
        createdAt: "2026-12-13T00:00:00Z",
      },
    });

    const state = useAuthStore.getState();
    expect(state.accessToken).toBe("jwt-token-123");
    expect(state.needsUsername).toBe(true);
    expect(state.user?.email).toBe("dev@example.com");

    state.setUser({
      ...state.user!,
      username: "aditya_dev",
    });
    expect(useAuthStore.getState().needsUsername).toBe(false);

    state.clearSession();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("builds valid suggested usernames from Google display names", () => {
    const suggested = buildSuggestedUsername("Aditya Sharma!", "aditya@gmail.com");
    expect(USERNAME_PATTERN.test(suggested)).toBe(true);
    expect(suggested).toBe("aditya_sharma");

    const shortFallback = buildSuggestedUsername("A", "a@gmail.com");
    expect(USERNAME_PATTERN.test(shortFallback)).toBe(true);
  });
});
