"use client";

import { PlusIcon, ToolWrenchIcon } from "@/components/icons/ChatIcons";
import { ChevronRightIcon, PluginGlyph } from "@/components/icons/PluginBrandIcons";
import type { McpPluginPreset } from "@/components/plugins/pluginCatalogData";
import type { ToolCatalogItem } from "@/types/chat.types";
import type { McpServerItem } from "@/types/mcp.types";
import styles from "./PluginsCatalogView.module.scss";

export function PresetSection({ title, items, findExisting, onAddPreset, onManageServer }: {
  title: string; items: McpPluginPreset[]; findExisting: (p: McpPluginPreset) => McpServerItem | undefined;
  onAddPreset: (p: McpPluginPreset) => void; onManageServer: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}><span>{title}</span><ChevronRightIcon size={15} /></h2>
      <div className={styles.grid}>
        {items.map((item) => {
          const existing = findExisting(item);
          return (
            <div key={item.id} className={styles.itemRow}>
              <div className={styles.itemLead}>
                <span className={styles.badge} style={{ background: item.badgeBg, color: item.badgeFg }}><PluginGlyph kind={item.glyph} /></span>
                <div className={styles.itemText}><span className={styles.itemName}>{item.name}</span><span className={styles.itemDesc}>{item.description}</span></div>
              </div>
              {existing ? (
                <button type="button" className={styles.connectedTag} onClick={() => onManageServer(existing.id)}>Manage</button>
              ) : (
                <button type="button" className={styles.plusAction} onClick={() => onAddPreset(item)} aria-label={`Add ${item.name}`}><PlusIcon size={18} /></button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function ConnectedAndSkillsSections({ servers, tools, mode, onManageServer }: {
  servers: McpServerItem[]; tools: ToolCatalogItem[]; mode: "connected" | "skills"; onManageServer: (id: string) => void;
}) {
  if (mode === "connected") {
    if (servers.length === 0) return null;
    return (
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}><span>Connected</span><ChevronRightIcon size={15} /></h2>
        <div className={styles.grid}>
          {servers.map((srv) => (
            <div key={srv.id} className={styles.itemRow}>
              <div className={styles.itemLead}>
                <span className={styles.badge}><ToolWrenchIcon size={18} /></span>
                <div className={styles.itemText}><span className={styles.itemName}>{srv.name}</span><span className={styles.itemDesc}>{srv.connectionStatus} · {srv.toolCount} tool(s)</span></div>
              </div>
              <button type="button" className={styles.connectedTag} onClick={() => onManageServer(srv.id)}>Manage</button>
            </div>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}><span>Enabled Skills &amp; MCP Tools ({tools.length})</span></h2>
      {tools.length === 0 ? <p className={styles.emptyState}>No matching tools found.</p> : (
        <div className={styles.grid}>
          {tools.map((tool) => (
            <div key={tool.name} className={styles.itemRow}>
              <div className={styles.itemLead}>
                <span className={styles.badge}><ToolWrenchIcon size={18} /></span>
                <div className={styles.itemText}><span className={styles.itemName}>{tool.name}</span><span className={styles.itemDesc}>{tool.description}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
