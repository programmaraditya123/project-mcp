"use client";

import { useState } from "react";
import { ToolWrenchIcon } from "@/components/icons/ChatIcons";
import type { ToolExecutionTrace } from "@/types/chat.types";
import styles from "./ToolCallCard.module.scss";

export interface ToolCallCardProps {
  trace: ToolExecutionTrace;
}

/** Expandable card displaying an MCP tool call, output, latency, and how it worked. */
export function ToolCallCard({ trace }: ToolCallCardProps) {
  const [expanded, setExpanded] = useState(false);
  const statusClass =
    trace.status === "ok" ? styles.ok : trace.status === "error" ? styles.error : styles.running;

  return (
    <div className={styles.card}>
      <div
        className={styles.header}
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((prev) => !prev)}
        onKeyDown={(e) => e.key === "Enter" && setExpanded((prev) => !prev)}
      >
        <span className={styles.titleRow}>
          <ToolWrenchIcon size={15} />
          <span>{trace.serverName ? `${trace.serverName} · ${trace.name}` : trace.name}</span>
        </span>
        <span className={styles.meta}>
          <span className={statusClass}>{trace.status}</span>
          {typeof trace.latency_ms === "number" && <span>{trace.latency_ms}ms</span>}
          <span>{expanded ? "Hide" : "Details"}</span>
        </span>
      </div>

      {expanded && (
        <div className={styles.details}>
          {trace.how_it_works && (
            <p className={styles.howText}>
              <strong>How it worked:</strong> {trace.how_it_works}
            </p>
          )}
          <pre className={styles.pre}>
            {JSON.stringify({ arguments: trace.arguments, result: trace.result }, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
