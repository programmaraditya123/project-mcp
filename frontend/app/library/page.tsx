import type { Metadata } from "next";
import { Suspense } from "react";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import { LibraryWorkspace } from "@/components/library/LibraryWorkspace";
import styles from "@/app/page.module.scss";

export const metadata: Metadata = {
  title: "Library",
  description:
    "Browse your saved Project-MCP conversations, documents, and MCP tool artifacts.",
};

const libraryCapabilities = [
  "saved-conversations",
  "pinned-favorites",
  "mcp-tool-artifacts",
  "grid-and-list-view",
] as const;

function LibraryFallback() {
  return (
    <main className={styles.loadingScreen}>
      <div className={styles.loadingInner}>
        <SparkleIcon size={28} />
        <span>Loading Library...</span>
      </div>
    </main>
  );
}

/** Dedicated /library route rendering the shared sidebar and Library card grid. */
export default function LibraryPage() {
  return (
    <div data-library-capabilities={libraryCapabilities.join(",")}>
      <Suspense fallback={<LibraryFallback />}>
        <LibraryWorkspace />
      </Suspense>
    </div>
  );
}
