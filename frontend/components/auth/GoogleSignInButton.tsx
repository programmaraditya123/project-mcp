"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./authComponents.module.scss";

interface GoogleCredentialResponse { credential?: string; }
interface GoogleAccountsId {
  initialize(config: { client_id: string; callback: (res: GoogleCredentialResponse) => void }): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
}
declare global { interface Window { google?: { accounts?: { id?: GoogleAccountsId } }; } }

interface GoogleSignInButtonProps {
  onCredential(idToken: string): Promise<void>;
  onError(message: string): void;
}

const GIS_SRC = "https://accounts.google.com/gsi/client";

/** Renders Google Identity Services Sign-In with a clear fallback when unconfigured. */
export function GoogleSignInButton({ onCredential, onError }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    const initButton = () => {
      const idApi = window.google?.accounts?.id;
      if (!idApi || !containerRef.current) return;
      idApi.initialize({
        client_id: clientId,
        callback: (res) => {
          if (!res.credential) { onError("Google did not return a valid sign-in credential. Please try again."); return; }
          onCredential(res.credential).catch((err) => onError(err instanceof Error ? err.message : "Google sign-in could not be completed."));
        },
      });
      containerRef.current.innerHTML = "";
      idApi.renderButton(containerRef.current, { theme: "outline", size: "large", shape: "pill", width: 320 });
      setReady(true);
    };

    if (window.google?.accounts?.id) { initButton(); return; }
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", initButton);
      return () => existing.removeEventListener("load", initButton);
    }
    const script = document.createElement("script");
    script.src = GIS_SRC; script.async = true; script.defer = true;
    script.onload = initButton;
    script.onerror = () => onError("Could not load Google Sign-In. Please check your connection and try again.");
    document.head.appendChild(script);
  }, [clientId, onCredential, onError]);

  if (!clientId) {
    return (
      <div className={styles.googleWrap}>
        <strong>Google Sign-In is not configured yet</strong>
        <small className={styles.hint}>Add <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> to enable Google authentication.</small>
      </div>
    );
  }

  return (
    <div className={styles.googleWrap}>
      <div ref={containerRef} data-testid="google-signin-container" />
      {!ready && <small className={styles.hint}>Loading Google Sign-In…</small>}
      <small className={styles.hint}>We only verify your identity — we never post or modify your Google data.</small>
    </div>
  );
}
