import type { Metadata } from "next";
import { Suspense } from "react";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { PluginsWorkspace } from "@/components/plugins/PluginsWorkspace";
import styles from "@/app/page.module.scss";

export const metadata: Metadata = {
  title: "Plugins",
  description:
    "Discover, connect, and manage universal MCP server plugins and skills.",
};

const pluginCapabilities = [
  "universal-mcp-catalog",
  "oauth-2-1-pkce",
  "api-key-and-jwt",
  "streamable-http-sse",
] as const;

function PluginsFallback() {
  return (
    <main className={styles.loadingScreen}>
      <div className={styles.loadingInner}>
        <SparkleIcon size={28} />
        <span>Loading Plugins...</span>
      </div>
    </main>
  );
}

/** Dedicated /plugins route rendering the shared sidebar and MCP Plugins catalog. */
export default function PluginsPage() {
  return (
    <div data-plugin-capabilities={pluginCapabilities.join(",")}>
      <Suspense fallback={<PluginsFallback />}>
        <PluginsWorkspace />
      </Suspense>
    </div>
  );
}
