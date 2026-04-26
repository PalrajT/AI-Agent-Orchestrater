import type { Metadata } from "next";
import "./globals.css";
import SessionProvider from "@/components/session-provider";
import UserMenu from "@/components/user-menu";

export const metadata: Metadata = {
  title: "Project V — Agentic Educational Orchestrator",
  description:
    "AI-powered course & quiz builder using agentic workflows with LangGraph, Vercel AI SDK, and human-in-the-loop approval. Generate comprehensive educational content with autonomous AI agents.",
  keywords: [
    "AI",
    "LangGraph",
    "Vercel AI SDK",
    "Agentic Workflows",
    "Education",
    "Course Builder",
    "Quiz Generator",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <div className="app-wrapper">
            <nav className="navbar">
              <div className="navbar-inner">
                <a href="/" className="logo">
                  <div className="logo-icon">⚡</div>
                  <div className="logo-text">
                    Project <span>V</span>
                  </div>
                </a>
                <UserMenu />
              </div>
            </nav>
            <main>{children}</main>
          </div>
        </SessionProvider>
      </body>
    </html>
  );
}
