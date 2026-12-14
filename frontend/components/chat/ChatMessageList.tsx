"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
// import { SparkleIcon } from "@/components/icons/BrandIcons";
import { ToolCallCard } from "@/components/chat/ToolCallCard";
import type { ChatMessageItem } from "@/types/chat.types";
import styles from "./ChatMessageList.module.scss";

export interface ChatMessageListProps {
  activeModel: string;
  messages: ChatMessageItem[];
}

/** Clean ChatGPT-style streaming conversation feed with Markdown and MCP tool cards. */
export function ChatMessageList({ activeModel, messages }: ChatMessageListProps) {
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
              {/* <span className={styles.assistantBadge} aria-hidden="true">
                <SparkleIcon size={16} />
              </span> */}
              <div className={styles.assistantBody}>
                {/* <span className={styles.modelTag}>{msg.model ?? activeModel}</span> */}
                {msg.toolTraces?.map((trace) => (
                  <ToolCallCard key={trace.call_id} trace={trace} />
                ))}
                <div className={styles.markdown}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.content || (msg.isStreaming ? "Thinking..." : "")}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
