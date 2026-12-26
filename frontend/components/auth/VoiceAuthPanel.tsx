"use client";

import { useEffect, useRef, useState } from "react";
import { chatApi, type VoiceChallenge, type VoiceProviderItem, type VoiceVerifyResult } from "../../lib/chatApi";
import styles from "./authComponents.module.scss";

interface VoiceAuthPanelProps {
  username: string;
  onError(message: string): void;
}

/** Voice passphrase challenge recorder connected to Fastify → FastAPI voice_auth module. */
export function VoiceAuthPanel({ username, onError }: VoiceAuthPanelProps) {
  const [challenge, setChallenge] = useState<VoiceChallenge | null>(null);
  const [providers, setProviders] = useState<VoiceProviderItem[]>([]);
  const [recording, setRecording] = useState(false);
  const [result, setResult] = useState<VoiceVerifyResult | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    chatApi.getVoiceProviders().then(setProviders).catch(() => setProviders([]));
    chatApi.createVoiceChallenge().then(setChallenge).catch((err) => onError(err instanceof Error ? err.message : "Could not load voice challenge."));
  }, [onError]);

  async function refreshChallenge() {
    setResult(null);
    try { setChallenge(await chatApi.createVoiceChallenge()); onError(""); } catch (err) { onError(err instanceof Error ? err.message : "Could not refresh challenge."); }
  }

  async function startRecording() {
    if (!challenge || typeof navigator === "undefined" || !navigator.mediaDevices) {
      onError("Microphone recording is not supported in this browser."); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result ?? "").split(",")[1] ?? "";
          try {
            setResult(await chatApi.verifyVoice({ user_id: username || "guest", challenge_phrase: challenge.phrase, audio_base64: base64 }));
            onError("");
          } catch (err) { onError(err instanceof Error ? err.message : "Voice verification failed."); }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder; recorder.start(); setRecording(true);
    } catch { onError("Microphone permission denied."); }
  }

  function stopRecording() { recorderRef.current?.stop(); setRecording(false); }
  const recommended = providers.find((item) => item.recommended);

  return (
    <div className={styles.googleWrap}>
      <strong>Voice passphrase verification</strong>
      <small className={styles.hint}>
        {recommended ? `Recommended free tier: ${recommended.name} (${recommended.free_tier})` : "Recommended: Groq Whisper (whisper-large-v3-turbo) via GROQ_API_KEY"}
      </small>
      {challenge && <div className={styles.otpBanner}><span>Read aloud: <strong>&ldquo;{challenge.phrase}&rdquo;</strong></span><button type="button" className={styles.linkBtn} onClick={() => void refreshChallenge()}>New phrase</button></div>}
      <button type="button" className={styles.primaryBtn} onClick={recording ? stopRecording : () => void startRecording()}>
        {recording ? "Stop & verify voice" : "Record passphrase"}
      </button>
      {result && <small className={`${styles.statusRow} ${result.verified ? styles.statusOk : styles.statusBad}`}>{result.message} (Score: {Math.round(result.passphrase_score * 100)}%)</small>}
    </div>
  );
}
