import type { Metadata } from "next";
import { Bricolage_Grotesque, IBM_Plex_Mono } from "next/font/google";
import { AgeGate } from "@/components/age-gate";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Ommogle - Replica",
  description:
    "Ommogle - Replica is a 1v1 face arena with solo scans, private rooms, ranked ladders, and a cleaner visual identity.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <div className="page-shell">
          <div className="page-noise" />
          <div className="page-orb page-orb-left" />
          <div className="page-orb page-orb-right" />
          <SiteHeader />
          <main className="mx-auto flex min-h-[calc(100vh-10rem)] w-full max-w-7xl flex-1 flex-col px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            {children}
          </main>
          <SiteFooter />
          <AgeGate />
        </div>
      </body>
    </html>
  );
}
