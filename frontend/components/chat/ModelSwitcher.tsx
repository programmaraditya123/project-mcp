"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/icons/NavIcons";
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

/** Top-bar AI model dropdown popover supporting Krutrim presets and custom IDs. */
export function ModelSwitcher({ provider, model, models, configured, onSelect }: ModelSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [customModel, setCustomModel] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const options = models.length > 0 ? models : FALLBACK_MODELS;
  const activeOption = options.find((item) => item.id === model);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const handleApplyCustom = () => {
    const trimmed = customModel.trim();
    if (!trimmed) return;
    void onSelect(provider || "krutrim", trimmed);
    setCustomModel("");
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={styles.wrapper}>
      <button type="button" className={styles.trigger} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className={styles.modelName}>{activeOption?.label ?? model}</span>
        <ChevronDownIcon size={15} />
      </button>
      {open && (
        <div className={styles.menu} role="menu" aria-label="Select AI model">
          <div className={styles.menuHeader}>
            <span>{provider || "krutrim"} models</span>
            <span className={`${styles.statusDot} ${configured ? styles.statusReady : ""}`} title={configured ? "API ready" : "KRUTRIM_API_KEY missing"} />
          </div>
          {options.map((item) => (
            <button key={`${item.provider}:${item.id}`} type="button" className={`${styles.optionBtn} ${item.id === model ? styles.optionActive : ""}`} onClick={() => { void onSelect(item.provider, item.id); setOpen(false); }}>
              <span className={styles.optionMeta}>
                <span className={styles.optionTitle}>{item.label}</span>
                <span className={styles.optionDesc}>{item.description}</span>
              </span>
              {item.id === model && <span className={styles.activeMark}>Active</span>}
            </button>
          ))}
          <div className={styles.customRow}>
            <input className={styles.input} value={customModel} placeholder="Custom model ID..." onChange={(e) => setCustomModel(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleApplyCustom()} />
            <button type="button" className={styles.applyBtn} onClick={handleApplyCustom}>Use</button>
          </div>
        </div>
      )}
    </div>
  );
}
