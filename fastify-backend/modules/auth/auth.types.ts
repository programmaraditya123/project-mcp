export type AuthMethod = "google" | "phone" | "voice";
export type SupportedPhoneCountry = "IN" | "US" | "CA";

export const COUNTRY_DIAL_CODES: Record<SupportedPhoneCountry, string> = {
  IN: "+91",
  US: "+1",
  CA: "+1",
};

export interface AuthUser {
  id: string;
  username: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  phoneNumber: string | null;
  phoneCountryCode: SupportedPhoneCountry | null;
  phoneVerifiedAt: string | null;
  voiceEnabled: boolean;
  voiceProfileId: string | null;
  primaryAuthMethod: AuthMethod;
  createdAt: string;
  updatedAt: string;
}

export interface TokenPayload {
  sub: string;
  username: string;
  method: AuthMethod;
  sid: string;
  type: "access" | "refresh";
}

export interface IssuedTokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshAfter: number;
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresIn: number;
  refreshAfter: number;
  refreshedAt: string;
  user: AuthUser;
}

export interface PhoneSendResponse {
  requestId: string;
  maskedPhone: string;
  country: SupportedPhoneCountry;
  expiresInSeconds: number;
}

export interface UsernameCheckResponse {
  username: string;
  available: boolean;
  source: "bloom" | "neon";
}

export interface SessionRequestMeta {
  userAgent: string | null;
  ipAddress: string | null;
}

export interface VoiceAuthProfileRecord {
  id: string;
  userId: string;
  embeddingRef: string | null;
  modelVersion: string | null;
  sampleCount: number;
  status: "pending" | "enrolled" | "disabled";
  enrolledAt: string | null;
  lastVerifiedAt: string | null;
}
