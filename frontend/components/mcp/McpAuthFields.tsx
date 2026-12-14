"use client";

import type { AuthFormState } from "@/components/mcp/mcpFormUtils";
import type { McpAuthType } from "@/types/mcp.types";
import styles from "./McpServerModal.module.scss";

export interface McpAuthFieldsProps {
  authType: McpAuthType;
  editing: boolean;
  state: AuthFormState;
  onChange: (patch: Partial<AuthFormState>) => void;
}

/** Dynamic credential input fields tailored to the chosen MCP authentication scheme. */
export function McpAuthFields({ authType, editing, state, onChange }: McpAuthFieldsProps) {
  if (authType === "none") return <p className={styles.hint}>Public MCP endpoint — no tokens, API keys, or secrets required.</p>;
  if (authType === "oauth2_1") {
    return (
      <div className={styles.group}>
        <p className={styles.hint}>Uses OAuth 2.1 + PKCE (S256) with RFC 9728/8414 discovery & DCR. Leave Client ID blank if provider supports DCR.</p>
        <div className={styles.row}>
          <label className={styles.field}>Client ID (optional)<input className={styles.input} value={state.oauthClientId} onChange={(e) => onChange({ oauthClientId: e.target.value })} placeholder="Auto via DCR" /></label>
          <label className={styles.field}>Client Secret (optional)<input className={styles.input} type="password" value={state.oauthClientSecret} onChange={(e) => onChange({ oauthClientSecret: e.target.value })} placeholder="Public PKCE if empty" /></label>
        </div>
        <label className={styles.field}>Scopes (optional)<input className={styles.input} value={state.oauthScope} onChange={(e) => onChange({ oauthScope: e.target.value })} placeholder="e.g. tools:read tools:execute" /></label>
      </div>
    );
  }
  if (authType === "api_key") {
    return (
      <div className={styles.group}>
        <div className={styles.row}>
          <label className={styles.field}>Header Name<input className={styles.input} value={state.headerName} onChange={(e) => onChange({ headerName: e.target.value })} placeholder="Authorization or x-api-key" /></label>
          <label className={styles.field}>Prefix (optional)<input className={styles.input} value={state.headerPrefix} onChange={(e) => onChange({ headerPrefix: e.target.value })} placeholder="Bearer (empty for none)" /></label>
        </div>
        <label className={styles.field}>{editing ? "New API Key (leave blank to keep)" : "API Key / Secret"}<input className={styles.input} type="password" required={!editing} value={state.apiKey} onChange={(e) => onChange({ apiKey: e.target.value })} placeholder="Stored encrypted with AES-256-GCM" /></label>
      </div>
    );
  }
  if (authType === "jwt_bearer") {
    return <label className={styles.field}>{editing ? "New JWT Token (leave blank to keep)" : "JWT Access Token"}<input className={styles.input} type="password" required={!editing} value={state.jwtToken} onChange={(e) => onChange({ jwtToken: e.target.value })} placeholder="eyJhbGciOi..." /></label>;
  }
  if (authType === "jwt_sign") {
    return (
      <div className={styles.group}>
        <div className={styles.row}>
          <label className={styles.field}>Algorithm<select className={styles.select} value={state.jwtAlg} onChange={(e) => onChange({ jwtAlg: e.target.value as "HS256" | "RS256" | "ES256" })}><option value="HS256">HS256</option><option value="RS256">RS256</option><option value="ES256">ES256</option></select></label>
          <label className={styles.field}>Expires (seconds)<input className={styles.input} type="number" min={30} max={86400} value={state.jwtExp} onChange={(e) => onChange({ jwtExp: e.target.value })} /></label>
        </div>
        <div className={styles.row}>
          <label className={styles.field}>Issuer (iss)<input className={styles.input} required={!editing} value={state.jwtIss} onChange={(e) => onChange({ jwtIss: e.target.value })} placeholder="project-mcp" /></label>
          <label className={styles.field}>Subject (sub)<input className={styles.input} required={!editing} value={state.jwtSub} onChange={(e) => onChange({ jwtSub: e.target.value })} placeholder="service-client" /></label>
        </div>
        <div className={styles.row}>
          <label className={styles.field}>Audience (aud)<input className={styles.input} required={!editing} value={state.jwtAud} onChange={(e) => onChange({ jwtAud: e.target.value })} placeholder="mcp-server" /></label>
          <label className={styles.field}>Key ID (kid, optional)<input className={styles.input} value={state.jwtKid} onChange={(e) => onChange({ jwtKid: e.target.value })} /></label>
        </div>
        <label className={styles.field}>{editing ? "New Signing Secret / Private Key (optional)" : "HMAC Secret or PEM Private Key"}<textarea className={styles.input} rows={2} required={!editing} value={state.jwtSecret} onChange={(e) => onChange({ jwtSecret: e.target.value })} placeholder="Shared secret or -----BEGIN PRIVATE KEY-----" /></label>
      </div>
    );
  }
  if (authType === "basic") {
    return (
      <div className={styles.row}>
        <label className={styles.field}>Username<input className={styles.input} required={!editing} value={state.username} onChange={(e) => onChange({ username: e.target.value })} /></label>
        <label className={styles.field}>{editing ? "New Password (optional)" : "Password"}<input className={styles.input} type="password" required={!editing} value={state.password} onChange={(e) => onChange({ password: e.target.value })} /></label>
      </div>
    );
  }
  return <label className={styles.field}>Custom Headers (JSON object)<textarea className={styles.input} rows={3} required={!editing} value={state.customHeadersRaw} onChange={(e) => onChange({ customHeadersRaw: e.target.value })} placeholder='{"X-API-Key": "...", "X-Client-ID": "..."}' /></label>;
}
