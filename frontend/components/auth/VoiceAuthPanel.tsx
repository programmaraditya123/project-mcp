"use client";

import { useEffect, useRef, useState } from "react";
import { chatApi, type VoiceChallenge, type VoiceProviderItem, type VoiceVerifyResult } from "../../lib/chatApi";
import type { AuthSessionResponse } from "../../types/auth";
import styles from "./authComponents.module.scss";

interface VoiceAuthPanelProps { username: string; onAuthenticated(session: AuthSessionResponse): void; onError(message: string): void; }

const stripMime = (raw: string) => raw.split(";")[0]?.trim() || "audio/webm";

/** Voice passphrase challenge recorder backed by Deepgram Nova-3 + ElevenLabs Scribe fallback. */
export function VoiceAuthPanel({ username, onAuthenticated, onError }: VoiceAuthPanelProps) {
  const [challenge, setChallenge] = useState<VoiceChallenge | null>(null);
  const [providers, setProviders] = useState<VoiceProviderItem[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VoiceVerifyResult | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    chatApi.getVoiceProviders().then(setProviders).catch(() => setProviders([]));
    chatApi.createVoiceChallenge().then(setChallenge).catch((err) => onErrorRef.current(err instanceof Error ? err.message : "Could not load voice challenge."));
  }, []);
  async function refreshChallenge() {
    setResult(null);
    try { setChallenge(await chatApi.createVoiceChallenge()); onErrorRef.current(""); }
    catch (err) { onErrorRef.current(err instanceof Error ? err.message : "Could not refresh challenge."); }
  }

  async function startRecording() {
    if (!challenge || typeof navigator === "undefined" || !navigator.mediaDevices) { onErrorRef.current("Microphone recording is not supported in this browser."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const mimeType = stripMime(recorder.mimeType || "audio/webm"), blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 100) { onErrorRef.current("No audio captured. Please speak clearly and try again."); return; }
        setBusy(true); const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result ?? "").split(",")[1] ?? "";
          try {
            const savedName = username.trim() || window.localStorage.getItem("tokenlessai.voice.username") || "guest";
            const res = await chatApi.verifyVoice({ user_id: savedName, username: savedName !== "guest" ? savedName : undefined, challenge_phrase: challenge.phrase, audio_base64: base64, mime_type: mimeType });
            setResult(res); onErrorRef.current("");
            if (res.verified && res.accessToken && res.user && res.expiresIn && res.refreshAfter && res.refreshedAt) {
              try { window.localStorage.setItem("tokenlessai.voice.username", res.user.username); } catch { /* ignore */ }
              if (typeof onAuthenticated === "function") onAuthenticated({ accessToken: res.accessToken, expiresIn: res.expiresIn, refreshAfter: res.refreshAfter, refreshedAt: res.refreshedAt, user: res.user });
              else onErrorRef.current("Voice verified! Please refresh the page to finish signing in.");
            }
          } catch (err) { onErrorRef.current(err instanceof Error ? err.message : "Voice verification failed."); } finally { setBusy(false); }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder; setResult(null); recorder.start(); setRecording(true);
    } catch { onErrorRef.current("Microphone permission denied."); }
  }

  const configured = providers.filter((item) => item.configured), stopRecording = () => { recorderRef.current?.stop(); setRecording(false); };

  return (
    <div className={styles.googleWrap}>
      <strong>Voice passphrase verification</strong>
      <small className={styles.hint}>
        {configured.length > 0 ? `Active: ${configured.map((p) => p.name).join(" → ")}` : "Requires Deepgram Nova-3 (DEEPGRAM_API_KEY) or ElevenLabs Scribe (ELEVENLABS_API_KEY) on the server."}
      </small>
      {challenge && <div className={styles.otpBanner}><span>Read aloud: <strong>&ldquo;{challenge.phrase}&rdquo;</strong></span><button type="button" className={styles.linkBtn} disabled={busy || recording} onClick={() => void refreshChallenge()}>New phrase</button></div>}
      <button type="button" className={styles.primaryBtn} disabled={busy || !challenge} onClick={recording ? stopRecording : () => void startRecording()}>
        {busy ? "Verifying voice…" : recording ? "Stop & verify voice" : "Record passphrase"}
      </button>
      {result && <small role="status" className={`${styles.statusRow} ${result.verified ? styles.statusOk : styles.statusBad}`}>{result.message} Heard: &ldquo;{result.transcript || "—"}&rdquo; ({Math.round(result.passphrase_score * 100)}% via {result.provider})</small>}
    </div>
  );
}
