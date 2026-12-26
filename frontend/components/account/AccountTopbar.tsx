"use client";

import Link from "next/link";
import { SITE_NAME } from "../chat/chatTypes";
import { SettingsIcon, UserIcon } from "../ui/AccountIcons";
import { ArrowLeftIcon } from "../ui/ChatIcons";
import { BrandLogo } from "../ui/Icons";
import styles from "./account.module.scss";

interface AccountTopbarProps {
  active: "profile" | "settings";
}

/** Shared sticky top navigation header for TokenlessAI Profile and Settings pages. */
export function AccountTopbar({ active }: AccountTopbarProps) {
  return (
    <header className={styles.topbar}>
      <div className={styles.topbarInner}>
        <Link href="/" className={styles.brand}>
          <BrandLogo size={26} />
          <span>{SITE_NAME}</span>
        </Link>
        <nav className={styles.navLinks} aria-label="Account navigation">
          <Link href="/" className={styles.navPill}>
            <ArrowLeftIcon size={14} />
            <span>Chat</span>
          </Link>
          <Link
            href="/profile"
            className={`${styles.navPill} ${active === "profile" ? styles.navActive : ""}`}
            aria-current={active === "profile" ? "page" : undefined}
          >
            <UserIcon size={14} />
            <span>Profile</span>
          </Link>
          <Link
            href="/settings"
            className={`${styles.navPill} ${active === "settings" ? styles.navActive : ""}`}
            aria-current={active === "settings" ? "page" : undefined}
          >
            <SettingsIcon size={14} />
            <span>Settings</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
