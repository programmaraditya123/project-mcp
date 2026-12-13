import type { Metadata } from "next";
import { Suspense } from "react";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { HomeScreen } from "@/components/workspace/HomeScreen";
import styles from "./page.module.scss";

export const metadata: Metadata = {
  title: "Workspace",
  description:
    "Authenticated Project-MCP conversational workspace with Google Auth and MCP tool support.",
};

const workspaceCapabilities = [
  "google-oauth",
  "redis-bloom-username",
  "neon-postgres",
  "mcp-tools",
] as const;

function WorkspaceFallback() {
  return (
    <main className={styles.loadingScreen}>
      <div className={styles.loadingInner}>
        <SparkleIcon size={28} />
        <span>Initializing Project-MCP...</span>
      </div>
    </main>
  );
}

/** Root entry page rendering the authenticated Project-MCP workspace shell. */
export default function HomePage() {
  return (
    <div data-workspace-capabilities={workspaceCapabilities.join(",")}>
      <Suspense fallback={<WorkspaceFallback />}>
        <HomeScreen />
      </Suspense>
    </div>
  );
}
