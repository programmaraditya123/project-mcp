import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { AuthProvider } from "../hooks/useAuth";
import "./globals.scss";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tokenlessai.vidorahub.in"),
  title: {
    default: "TokenlessAI — AI Chat & MCP Workspace",
    template: "%s | TokenlessAI",
  },
  description:
    "TokenlessAI (tokenlessai.vidorahub.in) — a responsive AI chat workspace with Google Sign-In, Telegram phone verification, and automatic session protection.",
  openGraph: {
    title: "TokenlessAI — AI Chat & MCP Workspace",
    description: "Chat with AI and connect Model Context Protocol tools securely.",
    url: "https://tokenlessai.vidorahub.in",
    siteName: "TokenlessAI",
    type: "website",
  },
};

interface RootLayoutProps {
  children: ReactNode;
}

/** Root layout configuring Inter typography, global tokens, and automatic 5-minute session refresh. */
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
