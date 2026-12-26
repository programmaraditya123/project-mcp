"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { SendIcon } from "../ui/ChatIcons";
import { SITE_DOMAIN, SITE_NAME } from "./chatTypes";
import styles from "./chat.module.scss";

interface ChatComposerProps {
  onSend(content: string): void;
  disabled?: boolean;
}

/** Floating rounded message composer with Enter-to-send and Shift+Enter newline support. */
export function ChatComposer({ onSend, disabled = false }: ChatComposerProps) {
  const [draft, setDraft] = useState("");

  function submitDraft() {
    const trimmed = draft.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setDraft("");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submitDraft();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitDraft();
    }
  }

  return (
    <div className={styles.composerArea}>
      <form className={styles.composer} onSubmit={handleSubmit}>
        <textarea
          className={styles.textarea}
          rows={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Message ${SITE_NAME}…`}
          aria-label={`Message ${SITE_NAME}`}
          disabled={disabled}
        />
        <button
          type="submit"
          className={styles.sendBtn}
          disabled={disabled || !draft.trim()}
          aria-label="Send message"
        >
          <SendIcon size={17} />
        </button>
      </form>
      <p className={styles.disclaimer}>
        {SITE_NAME} · Don't trust AI blindly , always cross check your answers
      </p>
    </div>
  );
}
