"use client";

import { useEffect, useRef } from "react";
import { BrandLogo } from "../ui/Icons";
import { SITE_NAME, SUGGESTION_PROMPTS, type ChatMessage } from "./chatTypes";
import styles from "./chat.module.scss";

interface ChatMessageListProps {
  messages: ChatMessage[];
  onPickPrompt(prompt: string): void;
}

/** Displays the Claude/ChatGPT/Gemini-style empty greeting or active message stream. */
export function ChatMessageList({ messages, onPickPrompt }: ChatMessageListProps) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div className={styles.stream}>
        <section className={styles.emptyState} aria-labelledby="chat-greeting">
          <BrandLogo size={42} />
          <h1 id="chat-greeting">How can I help you today?</h1>
          <p>
            Welcome to {SITE_NAME}. Ask a question, or request actions like merging PDFs to route straight to tools using zero LLM tokens.
          </p>
          <div className={styles.promptGrid}>
            {SUGGESTION_PROMPTS.map((item) => (
              <button key={item.label} type="button" className={styles.promptCard} onClick={() => onPickPrompt(item.prompt)}>
                <strong>{item.label}</strong>
                <span>{item.detail}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className={styles.stream} role="log" aria-live="polite" aria-label="Conversation messages">
      <div className={styles.messages}>
        {messages.map((message) =>
          message.role === "user" ? (
            <div key={message.id} className={styles.userRow}>
              <div className={styles.userBubble}>{message.content}</div>
            </div>
          ) : (
            <div key={message.id} className={styles.assistantRow}>
              <BrandLogo size={28} className={styles.assistantAvatar} />
              <div className={styles.assistantBody}>
                {message.toolInvocation && (
                  <div className={styles.toolBadge} role="status">
                    <span>Tool routed: {message.toolInvocation.tool_id}</span>
                    {message.tokensSaved ? <span> · Saved ~{message.tokensSaved} tokens</span> : null}
                  </div>
                )}
                <div>{message.content}</div>
              </div>
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
