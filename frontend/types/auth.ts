export type AuthMethod = "google" | "phone" | "voice";
export type SupportedPhoneCountry = "IN" | "US" | "CA";

export const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export interface CountryOption {
  code: SupportedPhoneCountry;
  name: string;
  dialCode: string;
  placeholder: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: "IN", name: "India", dialCode: "+91", placeholder: "9876543210" },
  { code: "US", name: "United States", dialCode: "+1", placeholder: "4155552671" },
  { code: "CA", name: "Canada", dialCode: "+1", placeholder: "4165550199" },
];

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

export interface AuthErrorPayload {
  error?: string;
  message?: string;
}
