"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleIcon } from "@/components/icons/BrandIcons";
import { useUiStore } from "@/stores/uiStore";
import styles from "./GoogleSignInButton.module.scss";

interface GoogleAccountsId {
  initialize: (cfg: { client_id: string; callback: (res: { credential?: string }) => void }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, string | number>) => void;
}
declare global {
  interface Window { google?: { accounts?: { id?: GoogleAccountsId } }; }
}
export interface GoogleSignInButtonProps {
  onCredential: (credential: string) => Promise<unknown>;
  isLoading?: boolean;
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
const isConfigured = Boolean(GOOGLE_CLIENT_ID) && !GOOGLE_CLIENT_ID.startsWith("your-");

/** Google Identity Services button adapting automatically between light and dark modes. */
export function GoogleSignInButton({ onCredential, isLoading = false }: GoogleSignInButtonProps) {
  const theme = useUiStore((s) => s.theme);
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const callbackRef = useRef(onCredential);
  const [scriptReady, setScriptReady] = useState(
    () => typeof window !== "undefined" && Boolean(window.google?.accounts?.id)
  );

  useEffect(() => { callbackRef.current = onCredential; }, [onCredential]);

  useEffect(() => {
    if (!isConfigured || window.google?.accounts?.id) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptReady(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    const idApi = window.google?.accounts?.id;
    if (!scriptReady || !idApi || !buttonRef.current || !isConfigured) return;
    idApi.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (res) => { if (res.credential) void callbackRef.current(res.credential); },
    });
    buttonRef.current.innerHTML = "";
    idApi.renderButton(buttonRef.current, {
      theme: theme === "dark" ? "filled_black" : "outline",
      size: "large", shape: "pill", width: 320, text: "continue_with",
    });
  }, [scriptReady, theme]);

  if (!isConfigured) {
    return (
      <div className={styles.fallbackNotice}>
        <GoogleIcon size={18} />
        <span>Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local to enable Google Sign-In</span>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div ref={buttonRef} className={styles.googleContainer} />
      {isLoading && <span className={styles.loadingText}>Verifying with Google &amp; Neon...</span>}
    </div>
  );
}
