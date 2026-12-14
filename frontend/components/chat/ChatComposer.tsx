"use client";

import { useState } from "react";
import { SendIcon, StopIcon, ToolWrenchIcon } from "@/components/icons/ChatIcons";
import styles from "./ChatComposer.module.scss";

export interface ChatComposerProps {
  isStreaming: boolean;
  enableTools: boolean;
  toolsCount?: number;
  activeModel: string;
  error: string | null;
  onToggleTools: (enabled: boolean) => void;
  onSend: (text: string) => Promise<void>;
  onStop: () => void;
}

/** Prompt composer with MCP tool toggle, active model label, and send/stop button. */
export function ChatComposer({
  isStreaming,
  enableTools,
  toolsCount = 0,
  activeModel,
  error,
  onToggleTools,
  onSend,
  onStop,
}: ChatComposerProps) {
  const [input, setInput] = useState("");

  const submit = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    void onSend(trimmed);
  };

  return (
    <div className={styles.dock}>
      {error && <div className={styles.errorBar}>{error}</div>}
      <div className={styles.box}>
        <textarea
          className={styles.textarea}
          rows={2}
          value={input}
          placeholder={`Ask ${activeModel} or invoke an MCP tool...`}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className={styles.footer}>
          <button
            type="button"
            className={`${styles.toolToggle} ${enableTools ? styles.toolActive : ""}`}
            onClick={() => onToggleTools(!enableTools)}
          >
            <ToolWrenchIcon size={14} />
            <span>{enableTools ? `MCP Tools: On (${toolsCount})` : "MCP Tools: Off"}</span>
          </button>
          {isStreaming ? (
            <button type="button" className={styles.sendBtn} onClick={onStop} aria-label="Stop response">
              <StopIcon size={16} />
            </button>
          ) : (
            <button type="button" className={styles.sendBtn} disabled={!input.trim()} onClick={submit} aria-label="Send message">
              <SendIcon size={17} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
