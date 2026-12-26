import type { GatewayToolInvocation } from "../../lib/chatApi";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  toolInvocation?: GatewayToolInvocation | null;
  tokensSaved?: number;
  provider?: string;
}

export interface ChatConversation {
  id: string;
  backendId?: string | null;
  title: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface PromptSuggestion {
  label: string;
  detail: string;
  prompt: string;
}

export const SITE_NAME = "TokenlessAI";
export const SITE_DOMAIN = "tokenlessai.vidorahub.in";
export const SITE_URL = `https://${SITE_DOMAIN}`;

export const SUGGESTION_PROMPTS: PromptSuggestion[] = [
  {
    label: "Merge PDF files",
    detail: "0 LLM tokens · routed to pdf.merge tool",
    prompt: "Please merge PDF files into one document",
  },
  {
    label: "Draft a concise update",
    detail: "Clear stakeholder release notes",
    prompt: "Write a concise release update announcing TokenlessAI authentication.",
  },
  {
    label: "Explain an architecture",
    detail: "Gateway, Cassandra, and AI service roles",
    prompt: "Explain how an API gateway, Cassandra, and an AI microservice work together.",
  },
  {
    label: "Review API design",
    detail: "Check naming, status codes, and security",
    prompt: "Give me a quick checklist for reviewing a production REST API before launch.",
  },
];

export function buildConversationTitle(prompt: string): string {
  const cleaned = prompt.trim().replace(/\s+/g, " ");
  return cleaned.length > 36 ? `${cleaned.slice(0, 36)}…` : cleaned;
}

export function createEmptyConversation(): ChatConversation {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    backendId: null,
    title: "New chat",
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}
