export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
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
    label: "Plan an MCP workflow",
    detail: "Break down tools and permissions clearly",
    prompt: "Help me design a secure Model Context Protocol workflow for my team.",
  },
  {
    label: "Draft a concise update",
    detail: "Clear stakeholder release notes",
    prompt: "Write a concise release update announcing TokenlessAI authentication.",
  },
  {
    label: "Explain an architecture",
    detail: "Gateway, database, and AI service roles",
    prompt: "Explain how an API gateway, PostgreSQL, and an AI microservice work together.",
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

export function createAssistantPreviewReply(prompt: string, username?: string): string {
  const greeting = username ? `Thanks, @${username}.` : "Thanks for your message.";
  return `${greeting} I received: "${prompt.trim()}" — live AI model streaming will connect here once the TokenlessAI reasoning microservice is enabled. You can manage your account and session anytime from the Sign in panel.`;
}

export function createEmptyConversation(): ChatConversation {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "New chat",
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}
