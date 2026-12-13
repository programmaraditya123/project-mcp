import { z } from "zod";

export const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

export const googleAuthSchema = z.object({
  credential: z.string().min(20, "Google ID token credential is required"),
});

export const usernameValueSchema = z
  .string()
  .trim()
  .transform((val) => val.toLowerCase())
  .refine((val) => USERNAME_REGEX.test(val), {
    message: "Username must be 3-24 chars using a-z, 0-9, or _",
  });

export const setUsernameSchema = z.object({
  username: usernameValueSchema,
});

export const usernameQuerySchema = z.object({
  username: z.string().trim().min(1, "username query is required"),
});

export type GoogleAuthInput = z.infer<typeof googleAuthSchema>;
export type SetUsernameInput = z.infer<typeof setUsernameSchema>;
export type UsernameQueryInput = z.infer<typeof usernameQuerySchema>;

/** Normalize raw username input to lowercase trimmed handle. */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Validate unknown input with a Zod schema and throw a typed 400 error on failure. */
export function parseWithSchema<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues.map((i) => i.message).join("; ");
    const err = new Error(message) as Error & { statusCode?: number; code?: string };
    err.statusCode = 400;
    err.code = "VALIDATION_ERROR";
    throw err;
  }
  return result.data;
}
