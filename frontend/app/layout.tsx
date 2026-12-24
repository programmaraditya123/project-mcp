import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Project-MCP",
  description: "Welcome to Project-MCP.",
};

interface RootLayoutProps {
  children: ReactNode;
}

/** Plain root HTML layout without stylesheets, fonts, or theme wrappers. */
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
