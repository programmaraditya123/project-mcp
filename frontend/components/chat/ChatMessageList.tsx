"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { ToolCallCard } from "@/components/chat/ToolCallCard";
import type { ChatMessageItem } from "@/types/chat.types";
import styles from "./ChatMessageList.module.scss";

export interface ChatMessageListProps {
  username: string;
  activeModel: string;
  messages: ChatMessageItem[];
  onPromptSelect: (prompt: string) => void;
}

const STARTER_PROMPTS = [
  "Calculate (128 * 42) / 7 using the math tool",
  "What is the current UTC time?",
  'Validate this JSON: {"service": "mcp", "live": true}',
];

/** Gemini/Claude-style streaming message feed with Markdown and MCP tool cards. */
export function ChatMessageList({
  username,
  activeModel,
  messages,
  onPromptSelect,
}: ChatMessageListProps) {
  if (messages.length === 0) {
    return (
      <div className={styles.scrollArea}>
        <div className={styles.hero}>
          <SparkleIcon size={30} />
          <h1 className={styles.heroTitle}>Hello, {username}</h1>
          <p className={styles.heroSub}>
            Powered by Krutrim ({activeModel}) with live MCP tool calling &amp; Cassandra logs.
          </p>
          <div className={styles.chips}>
            {STARTER_PROMPTS.map((prompt) => (
              <button key={prompt} type="button" className={styles.chip} onClick={() => onPromptSelect(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.scrollArea}>
      <div className={styles.inner}>
        {messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className={styles.userRow}>
              {msg.content}
            </div>
          ) : (
            <div key={msg.id} className={styles.assistantRow}>
              <span className={styles.modelTag}>{msg.model ?? activeModel}</span>
              {msg.toolTraces?.map((trace) => (
                <ToolCallCard key={trace.call_id} trace={trace} />
              ))}
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {msg.content || (msg.isStreaming ? "Thinking..." : "")}
              </ReactMarkdown>
            </div>
          )
        )}
      </div>
    </div>
  );
}
