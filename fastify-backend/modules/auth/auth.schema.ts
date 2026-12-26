import { z } from "zod";
import { COUNTRY_DIAL_CODES, type SupportedPhoneCountry } from "./auth.types.js";

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{2,29}$/;

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_REGEX, "Username must be 3-30 lowercase chars (a-z, 0-9, _, -)");

export const countrySchema = z.enum(["IN", "US", "CA"]);

export function normalizePhoneForCountry(
  country: SupportedPhoneCountry,
  rawPhone: string,
): string {
  const digits = rawPhone.replace(/[^\d]/g, "");
  const dialDigits = COUNTRY_DIAL_CODES[country].slice(1);
  const national = digits.startsWith(dialDigits) && digits.length === dialDigits.length + 10
    ? digits.slice(dialDigits.length)
    : digits;

  if (country === "IN" && !/^[6-9]\d{9}$/.test(national)) {
    throw new Error("Indian phone number must be 10 digits starting with 6-9");
  }
  if ((country === "US" || country === "CA") && !/^[2-9]\d{9}$/.test(national)) {
    throw new Error(`${country} phone number must be a valid 10-digit North American number`);
  }
  return `${COUNTRY_DIAL_CODES[country]}${national}`;
}

export const usernameCheckQuerySchema = z.object({ username: usernameSchema });

export const googleAuthSchema = z.object({
  idToken: z.string().min(20, "Valid Google ID token is required"),
  username: usernameSchema.optional(),
});

export const phoneSendSchema = z
  .object({
    country: countrySchema,
    phoneNumber: z.string().min(10).max(20),
  })
  .superRefine((data, ctx) => {
    try {
      normalizePhoneForCountry(data.country, data.phoneNumber);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["phoneNumber"],
        message: err instanceof Error ? err.message : "Invalid phone number",
      });
    }
  });

export const phoneVerifySchema = z
  .object({
    requestId: z.string().min(6, "Telegram requestId is required"),
    code: z.string().regex(/^\d{4,8}$/, "Verification code must be 4-8 digits"),
    country: countrySchema,
    phoneNumber: z.string().min(10).max(20),
    username: usernameSchema.optional(),
  })
  .superRefine((data, ctx) => {
    try {
      normalizePhoneForCountry(data.country, data.phoneNumber);
    } catch (err) {
      ctx.addIssue({
        code: "custom",
        path: ["phoneNumber"],
        message: err instanceof Error ? err.message : "Invalid phone number",
      });
    }
  });

export const voiceAuthSchema = z.object({
  sampleRef: z.string().min(1),
  modelVersion: z.string().min(1).optional(),
});
