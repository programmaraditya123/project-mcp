import { z } from "zod";

export const chatMessageSchema = z.object({
  role: z.enum(["system", "user", "assistant", "tool"]),
  content: z.string().nullable().optional(),
  tool_calls: z.array(z.record(z.string(), z.unknown())).optional(),
  tool_call_id: z.string().optional(),
  name: z.string().optional(),
});

export const chatStreamSchema = z.object({
  conversationId: z.string().min(1).max(128).default("default"),
  provider: z.string().min(1).max(64).optional(),
  model: z.string().min(1).max(128).optional(),
  messages: z.array(chatMessageSchema).min(1).max(60),
  enableTools: z.boolean().default(true),
  maxTokens: z.number().int().min(64).max(8192).default(2048),
});

export const modelSelectSchema = z.object({
  provider: z.string().min(1).max(64).default("krutrim"),
  model: z.string().min(1).max(128),
});

export const logsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

/** Parse input payload using a Zod schema, throwing 400 on failure. */
export function parseChatPayload<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw Object.assign(new Error(message || "Invalid chat request"), {
      statusCode: 400,
      code: "VALIDATION_ERROR",
    });
  }
  return parsed.data;
}
