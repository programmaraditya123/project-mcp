import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { SparkleIcon } from "@/components/icons/BrandIcons";
import styles from "./login.module.scss";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to Project-MCP using Google OAuth 2.0 to access MCP tools and AI chat.",
  robots: {
    index: false,
    follow: false,
  },
};

const loginFeatures = [
  "Google OAuth 2.0 ID token verification",
  "RedisBloom instant username check",
  "Neon PostgreSQL persistence",
] as const;

function LoginFallback() {
  return (
    <main className={styles.container}>
      <div className={styles.loader}>
        <SparkleIcon size={24} />
        <span>Loading Google Sign-In...</span>
      </div>
    </main>
  );
}

/** Public login route page rendering the Google-only AuthCard flow. */
export default function LoginPage() {
  return (
    <div data-auth-features={loginFeatures.join(",")}>
      <Suspense fallback={<LoginFallback />}>
        <LoginScreen />
      </Suspense>
    </div>
  );
}
