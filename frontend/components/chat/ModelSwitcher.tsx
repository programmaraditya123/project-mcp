"use client";

import { useState } from "react";
import type { ModelDescriptor } from "@/types/chat.types";
import styles from "./ModelSwitcher.module.scss";

export interface ModelSwitcherProps {
  provider: string;
  model: string;
  models: ModelDescriptor[];
  configured: boolean;
  onSelect: (provider: string, model: string) => Promise<void>;
}

const FALLBACK_MODELS: ModelDescriptor[] = [
  { id: "gpt-oss-120b", label: "Krutrim ChatGPT (gpt-oss-120b)", provider: "krutrim", description: "Default" },
  { id: "gpt-oss-20b", label: "Krutrim ChatGPT Mini (gpt-oss-20b)", provider: "krutrim", description: "Fast" },
  { id: "gemma-4-31b-it", label: "Gemma 4 31B Instruct", provider: "krutrim", description: "Gemma" },
  { id: "Qwen3.5-9B", label: "Qwen 3.5 9B", provider: "krutrim", description: "Qwen" },
];

/** Runtime AI model switcher supporting Krutrim presets and custom model IDs. */
export function ModelSwitcher({ provider, model, models, configured, onSelect }: ModelSwitcherProps) {
  const [customModel, setCustomModel] = useState("");
  const options = models.length > 0 ? models : FALLBACK_MODELS;
  const hasActive = options.some((item) => item.id === model);

  const handleApplyCustom = () => {
    const trimmed = customModel.trim();
    if (!trimmed) return;
    void onSelect(provider || "krutrim", trimmed);
    setCustomModel("");
  };

  return (
    <div className={styles.card}>
      <span className={styles.label}>AI Model ({provider})</span>
      <select
        className={styles.select}
        value={model}
        aria-label="Select AI model"
        onChange={(e) => void onSelect(provider || "krutrim", e.target.value)}
      >
        {!hasActive && <option value={model}>Custom ({model})</option>}
        {options.map((item) => (
          <option key={`${item.provider}:${item.id}`} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      <div className={styles.customRow}>
        <input
          className={styles.input}
          type="text"
          value={customModel}
          placeholder="Custom model ID..."
          onChange={(e) => setCustomModel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleApplyCustom()}
        />
        <button type="button" className={styles.applyBtn} onClick={handleApplyCustom}>
          Use
        </button>
      </div>
      <span className={styles.badge}>
        {configured ? "Krutrim API ready" : "Set KRUTRIM_API_KEY on FastAPI"}
      </span>
    </div>
  );
}
