"use client";

import { create } from "zustand";
import type { PublicUser } from "@/types/auth.types";

export interface AuthState {
  user: PublicUser | null;
  accessToken: string | null;
  needsUsername: boolean;
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;
  setSession: (payload: {
    user: PublicUser;
    accessToken: string;
    needsUsername: boolean;
  }) => void;
  setUser: (user: PublicUser) => void;
  setHydrated: (hydrated: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearSession: () => void;
}

/** In-memory Zustand auth store (refresh token stays in HTTP-only cookie). */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  needsUsername: false,
  isHydrated: false,
  isLoading: false,
  error: null,
  setSession: ({ user, accessToken, needsUsername }) =>
    set({
      user,
      accessToken,
      needsUsername,
      isHydrated: true,
      isLoading: false,
      error: null,
    }),
  setUser: (user) =>
    set({
      user,
      needsUsername: !user.username,
      error: null,
    }),
  setHydrated: (isHydrated) => set({ isHydrated }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error, isLoading: false }),
  clearSession: () =>
    set({
      user: null,
      accessToken: null,
      needsUsername: false,
      isHydrated: true,
      isLoading: false,
      error: null,
    }),
}));
