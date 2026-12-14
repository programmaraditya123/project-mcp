"use client";

import { useEffect, type ReactNode } from "react";
import { useUiStore } from "@/stores/uiStore";

export interface ThemeProviderProps {
  children: ReactNode;
}

/** Hydrates and synchronizes light/dark theme attributes on the root document element. */
export function ThemeProvider({ children }: ThemeProviderProps) {
  const theme = useUiStore((s) => s.theme);
  const hydrateUi = useUiStore((s) => s.hydrateUi);

  useEffect(() => {
    hydrateUi();
  }, [hydrateUi]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
  }, [theme]);

  return <>{children}</>;
}

/** Formats concise two-letter initials for sidebar user avatars. */
export function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/** Reads the active theme mode safely in non-React contexts. */
export function getActiveThemeAttr(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}
