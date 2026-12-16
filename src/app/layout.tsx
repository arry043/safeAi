import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { AppHeader } from "@/components/layout/AppHeader";
import { PageContainer } from "@/components/layout/PageContainer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pulse | Service Operations Dashboard",
  description: "Monitor service usage, reliability, performance and operational costs from one focused dashboard.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={GeistSans.className}>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <AppHeader />
        <main id="content" tabIndex={-1}>
          <PageContainer>{children}</PageContainer>
        </main>
      </body>
    </html>
  );
}
