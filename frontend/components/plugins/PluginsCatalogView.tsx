"use client";

import { useState } from "react";
import { ChevronDownIcon, SearchIcon } from "@/components/icons/NavIcons";
import { ArrowUpRightIcon, FilterLinesIcon } from "@/components/icons/PluginBrandIcons";
import { ConnectedAndSkillsSections, PresetSection } from "@/components/plugins/PluginCatalogGrid";
import { MCP_PLUGIN_PRESETS, type McpPluginPreset } from "@/components/plugins/pluginCatalogData";
import type { ToolCatalogItem } from "@/types/chat.types";
import type { McpServerItem } from "@/types/mcp.types";
import styles from "./PluginsCatalogView.module.scss";

export interface PluginsCatalogViewProps {
  servers: McpServerItem[];
  tools: ToolCatalogItem[];
  onAddCustom: () => void;
  onAddPreset: (preset: McpPluginPreset) => void;
  onManageDrawer: () => void;
  onManageServer: (id: string) => void;
}

/** ChatGPT-style Plugins & Skills directory view wired to real MCP servers and tools. */
export function PluginsCatalogView({
  servers, tools, onAddCustom, onAddPreset, onManageDrawer, onManageServer,
}: PluginsCatalogViewProps) {
  const [tab, setTab] = useState<"plugins" | "skills">("plugins");
  const [query, setQuery] = useState("");
  const [connectedOnly, setConnectedOnly] = useState(false);
  const q = query.trim().toLowerCase();
  const findExisting = (preset: McpPluginPreset) =>
    servers.find((s) => s.name.toLowerCase() === preset.name.toLowerCase() || s.serverUrl === preset.serverUrl);

  const filterPreset = (p: McpPluginPreset) =>
    (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) && (!connectedOnly || Boolean(findExisting(p)));

  const popular = MCP_PLUGIN_PRESETS.filter((p) => p.section === "popular" && filterPreset(p));
  const newer = MCP_PLUGIN_PRESETS.filter((p) => p.section === "new" && filterPreset(p));
  const filteredServers = servers.filter((s) => !q || s.name.toLowerCase().includes(q) || (s.description ?? "").toLowerCase().includes(q));
  const filteredTools = tools.filter((t) => !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.titleRow}>
          <h1 className={styles.heading}>Plugins</h1>
          <div className={styles.headerControls}>
            <div className={styles.searchPill}><SearchIcon size={15} /><input className={styles.searchInput} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search plugins" /></div>
            <button type="button" className={styles.addPill} onClick={onAddCustom}><span>Add</span><ChevronDownIcon size={14} /></button>
          </div>
        </div>
        <div className={styles.subRow}>
          <div className={styles.tabs}>
            <button type="button" className={`${styles.tabBtn} ${tab === "plugins" ? styles.tabActive : ""}`} onClick={() => setTab("plugins")}>Plugins</button>
            <button type="button" className={`${styles.tabBtn} ${tab === "skills" ? styles.tabActive : ""}`} onClick={() => setTab("skills")}>Skills</button>
          </div>
          <div className={styles.rightMeta}>
            <button type="button" className={styles.manageBtn} onClick={onManageDrawer}><span>Manage</span><ArrowUpRightIcon size={14} /></button>
            <span className={styles.divider} aria-hidden="true" />
            <button type="button" className={`${styles.filterBtn} ${connectedOnly ? styles.filterActive : ""}`} onClick={() => setConnectedOnly((v) => !v)} aria-label="Filter connected" title="Show connected only"><FilterLinesIcon size={16} /></button>
          </div>
        </div>
        {tab === "plugins" ? (
          <>
            <ConnectedAndSkillsSections servers={filteredServers} tools={filteredTools} mode="connected" onManageServer={onManageServer} />
            <PresetSection title="Popular" items={popular} findExisting={findExisting} onAddPreset={onAddPreset} onManageServer={onManageServer} />
            <PresetSection title="New & Noteworthy" items={newer} findExisting={findExisting} onAddPreset={onAddPreset} onManageServer={onManageServer} />
          </>
        ) : (
          <ConnectedAndSkillsSections servers={filteredServers} tools={filteredTools} mode="skills" onManageServer={onManageServer} />
        )}
      </div>
    </div>
  );
}
