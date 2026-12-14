"use client";

import { MoonIcon, SunIcon } from "@/components/icons/NavIcons";
import { useUiStore } from "@/stores/uiStore";
import styles from "./ThemeToggle.module.scss";

export interface ThemeToggleProps {
  variant?: "pill" | "segmented";
}

/** Accessible light/dark mode switcher for both Login and Workspace screens. */
export function ThemeToggle({ variant = "pill" }: ThemeToggleProps) {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  if (variant === "segmented") {
    return (
      <div className={styles.segmented} role="group" aria-label="Color theme">
        <button
          type="button"
          className={`${styles.segBtn} ${theme === "light" ? styles.segActive : ""}`}
          onClick={() => setTheme("light")}
          aria-pressed={theme === "light"}
          title="Light mode"
        >
          <SunIcon size={14} />
          <span>Light</span>
        </button>
        <button
          type="button"
          className={`${styles.segBtn} ${theme === "dark" ? styles.segActive : ""}`}
          onClick={() => setTheme("dark")}
          aria-pressed={theme === "dark"}
          title="Dark mode"
        >
          <MoonIcon size={14} />
          <span>Dark</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={styles.pill}
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      {theme === "light" ? <MoonIcon size={15} /> : <SunIcon size={15} />}
      <span>{theme === "light" ? "Dark" : "Light"}</span>
    </button>
  );
}
