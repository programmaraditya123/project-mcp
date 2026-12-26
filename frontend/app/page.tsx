import type { Metadata } from "next";
import { ChatWorkspace } from "../components/chat/ChatWorkspace";

export const metadata: Metadata = {
  title: "TokenlessAI — AI Chat",
  description: "Start a conversation in TokenlessAI at tokenlessai.vidorahub.in.",
};

/** Home route rendering the responsive Claude/ChatGPT/Gemini-style TokenlessAI chat workspace. */
export default function HomePage() {
  return <ChatWorkspace />;
}
