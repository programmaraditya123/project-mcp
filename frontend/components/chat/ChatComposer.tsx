"use client";

import { useState } from "react";
import { PlusIcon, SendIcon, StopIcon } from "@/components/icons/ChatIcons";
import { ThinkIcon } from "@/components/icons/NavIcons";
import styles from "./ChatComposer.module.scss";

export interface ChatComposerProps {
  isStreaming: boolean;
  enableTools: boolean;
  toolsCount?: number;
  activeModel: string;
  error: string | null;
  centered?: boolean;
  onToggleTools: (enabled: boolean) => void;
  onSend: (text: string) => Promise<void>;
  onStop: () => void;
  onOpenMcp?: () => void;
}

/** ChatGPT-style floating pill composer with MCP tool toggle and send/stop trigger. */
export function ChatComposer({
  isStreaming, enableTools, toolsCount = 0, activeModel, error, centered = false,
  onToggleTools, onSend, onStop, onOpenMcp,
}: ChatComposerProps) {
  const [input, setInput] = useState("");

  const submit = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    void onSend(trimmed);
  };

  return (
    <div className={centered ? styles.dockCentered : styles.dock}>
      {error && <div className={styles.errorBar}>{error}</div>}
      <div className={styles.pill}>
        <button type="button" className={styles.plusBtn} onClick={onOpenMcp} aria-label="Manage MCP servers" title="Connect or manage MCP servers">
          <PlusIcon size={18} />
        </button>
        <textarea
          className={styles.textarea}
          rows={1}
          value={input}
          placeholder={`Ask ${activeModel}...`}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.toolToggle} ${enableTools ? styles.toolActive : ""}`}
            onClick={() => onToggleTools(!enableTools)}
            title={enableTools ? "Disable MCP tools" : "Enable MCP tools"}
          >
            <ThinkIcon size={15} />
            <span>{enableTools ? `MCP (${toolsCount})` : "MCP Off"}</span>
          </button>
          {isStreaming ? (
            <button type="button" className={styles.sendBtn} onClick={onStop} aria-label="Stop response">
              <StopIcon size={15} />
            </button>
          ) : (
            <button type="button" className={styles.sendBtn} disabled={!input.trim()} onClick={submit} aria-label="Send message">
              <SendIcon size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
