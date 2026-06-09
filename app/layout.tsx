import type { Metadata } from "next";
import AppHeader from "@/components/AppHeader";
import DevTools from "@/components/DevTools";
import "./globals.css";

export const metadata: Metadata = {
  title: "Whisper",
  description: "Ask privately. Creators answer publicly. Your identity stays yours.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ background: "#F7F4FF" }}>
      <head>
        <meta name="color-scheme" content="light" />
      </head>
      <body style={{ width: "100%", minHeight: "100vh", background: "#F7F4FF" }}>
        <AppHeader />
        <main style={{ width: "100%" }}>{children}</main>
        <DevTools />
      </body>
    </html>
  );
}
