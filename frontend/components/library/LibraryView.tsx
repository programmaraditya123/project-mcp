"use client";

import { useState } from "react";
import { FileTypeIcon, GridViewIcon, ListViewIcon } from "@/components/icons/LibraryIcons";
import { ChevronDownIcon, SearchIcon } from "@/components/icons/NavIcons";
import { FilterLinesIcon } from "@/components/icons/PluginBrandIcons";
import { filterLibraryItems, type LibraryCardItem, type LibraryTab } from "@/lib/libraryItems";
import styles from "./LibraryView.module.scss";

export interface LibraryViewProps {
  items: LibraryCardItem[];
  onNew: () => void;
  onSelectItem: (item: LibraryCardItem) => void;
}

const TABS: Array<{ id: LibraryTab; label: string }> = [
  { id: "suggested", label: "Suggested" },
  { id: "favorites", label: "Favorites" },
  { id: "folders", label: "Folders" },
  { id: "images", label: "Images" },
  { id: "all", label: "All" },
];

/** ChatGPT-style Library directory with grid/list toggle, search, tabs, and document cards. */
export function LibraryView({ items, onNew, onSelectItem }: LibraryViewProps) {
  const [tab, setTab] = useState<LibraryTab>("suggested");
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const visible = filterLibraryItems(items, tab, query);
  const kindClass = (kind: LibraryCardItem["kind"]) =>
    kind === "pdf" ? styles.kindPdf : kind === "mcp" ? styles.kindMcp : styles.kindDoc;

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.topRow}>
          <h1 className={styles.heading}>Library</h1>
          <div className={styles.controls}>
            <button type="button" className={styles.iconBtn} onClick={() => setTab("favorites")} aria-label="Filter favorites" title="Favorites"><FilterLinesIcon size={16} /></button>
            <button type="button" className={`${styles.iconBtn} ${layout === "grid" ? styles.iconActive : ""}`} onClick={() => setLayout("grid")} aria-label="Grid view"><GridViewIcon size={16} /></button>
            <button type="button" className={`${styles.iconBtn} ${layout === "list" ? styles.iconActive : ""}`} onClick={() => setLayout("list")} aria-label="List view"><ListViewIcon size={16} /></button>
            <div className={styles.searchPill}><SearchIcon size={15} /><input className={styles.searchInput} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search library" /></div>
            <button type="button" className={styles.newPill} onClick={onNew}><span>New</span><ChevronDownIcon size={14} /></button>
          </div>
        </div>
        <div className={styles.tabs}>
          {TABS.map((t) => (
            <button key={t.id} type="button" className={`${styles.tabBtn} ${tab === t.id ? styles.tabActive : ""}`} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>
        {visible.length === 0 ? (
          <p className={styles.empty}>No library items match this view yet.</p>
        ) : layout === "grid" ? (
          <div className={styles.grid}>
            {visible.map((item) => (
              <button key={item.id} type="button" className={styles.card} onClick={() => onSelectItem(item)} title={item.title}>
                <div className={styles.cardHead}><span className={kindClass(item.kind)}><FileTypeIcon kind={item.kind} size={18} /></span><span className={styles.cardTitle}>{item.title}</span></div>
                <div className={`${styles.cardBody} ${kindClass(item.kind)}`}><FileTypeIcon kind={item.kind} size={42} /></div>
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.list}>
            {visible.map((item) => (
              <button key={item.id} type="button" className={styles.listRow} onClick={() => onSelectItem(item)}>
                <div className={styles.cardHead}><span className={kindClass(item.kind)}><FileTypeIcon kind={item.kind} size={18} /></span><span className={styles.cardTitle}>{item.title}</span></div>
                <span className={styles.listMeta}>{item.folder} · {item.subtitle}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
