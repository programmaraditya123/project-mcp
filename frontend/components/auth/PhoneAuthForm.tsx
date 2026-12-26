"use client";

import { useState, type FormEvent } from "react";
import { authApi } from "../../lib/authApi";
import { COUNTRY_OPTIONS, type PhoneSendResponse, type SupportedPhoneCountry } from "../../types/auth";
import styles from "./authComponents.module.scss";

interface PhoneAuthFormProps {
  username: string;
  onVerified(input: { requestId: string; code: string; country: SupportedPhoneCountry; phoneNumber: string; username?: string }): Promise<void>;
  onError(message: string): void;
}

/** Two-step Telegram Gateway verification form supporting India, United States, and Canada. */
export function PhoneAuthForm({ username, onVerified, onError }: PhoneAuthFormProps) {
  const [country, setCountry] = useState<SupportedPhoneCountry>("IN");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<PhoneSendResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = COUNTRY_OPTIONS.find((item) => item.code === country) ?? COUNTRY_OPTIONS[0];

  async function handleSendOtp(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    try {
      setPending(await authApi.sendPhoneCode(country, phoneNumber));
      onError("");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not send the verification code. Please check your number.");
    } finally { setBusy(false); }
  }

  async function handleVerifyOtp(event: FormEvent) {
    event.preventDefault();
    if (!pending) return;
    setBusy(true);
    try {
      await onVerified({ requestId: pending.requestId, code, country, phoneNumber, username: username || undefined });
      setPending(null); setCode("");
    } catch (err) {
      onError(err instanceof Error ? err.message : "The code entered is invalid or has expired.");
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={pending ? handleVerifyOtp : handleSendOtp}>
      <div className={styles.field}>
        <label htmlFor="phone-country" className={styles.label}>Country or region</label>
        <select id="phone-country" value={country} onChange={(e) => { setCountry(e.target.value as SupportedPhoneCountry); setPending(null); setCode(""); }} className={styles.select}>
          {COUNTRY_OPTIONS.map((opt) => <option key={opt.code} value={opt.code}>{opt.name} ({opt.dialCode})</option>)}
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor="phone-number" className={styles.label}>Mobile number ({selected.dialCode})</label>
        <input id="phone-number" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder={selected.placeholder} className={styles.input} disabled={Boolean(pending)} required />
        <small className={styles.hint}>Enter your 10-digit number. Codes are delivered via Telegram.</small>
      </div>
      {pending && (
        <>
          <div className={styles.otpBanner}>
            <span>Code sent to <strong>{pending.maskedPhone}</strong></span>
            <button type="button" className={styles.linkBtn} onClick={() => { setPending(null); setCode(""); }}>Change number</button>
          </div>
          <div className={styles.field}>
            <label htmlFor="telegram-otp" className={styles.label}>6-digit verification code</label>
            <input id="telegram-otp" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter code from Telegram" className={styles.input} required />
          </div>
        </>
      )}
      <button type="submit" disabled={busy} className={styles.primaryBtn}>
        {busy ? "Verifying…" : pending ? "Verify code & sign in" : "Send verification code"}
      </button>
    </form>
  );
}
