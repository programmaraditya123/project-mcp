import { z } from "zod";

export const conversationListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const conversationParamsSchema = z.object({
  conversationId: z.string().min(1).max(128),
});

export const conversationUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(140).optional(),
    pinned: z.boolean().optional(),
  })
  .refine((data) => data.title !== undefined || data.pinned !== undefined, {
    message: "At least one of title or pinned is required",
  });

export interface ConversationRecord {
  conversation_id: string;
  user_id: string;
  title: string;
  pinned: boolean;
  provider: string;
  model: string;
  message_count: number;
  last_message_preview: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationsListResponse {
  user_id: string;
  storage_backend: "astra_db" | "cassandra" | "memory_fallback";
  conversations: ConversationRecord[];
}

export interface ConversationDetailResponse {
  conversation: ConversationRecord;
  messages: Array<Record<string, unknown>>;
  storage_backend: "astra_db" | "cassandra" | "memory_fallback";
}

export type ConversationUpdateBody = z.infer<typeof conversationUpdateSchema>;
