import type { Metadata, Viewport } from "next";
import DevTools from "@/components/DevTools";
import StagingBanner from "@/components/StagingBanner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Whisper",
  description: "A social app for posts, Replies, Public Answers, clips, and live moments.",
  robots: process.env.DEPLOYMENT_ENV === "staging" || process.env.NEXT_PUBLIC_DEPLOYMENT_ENV === "staging"
    ? { index: false, follow: false }
    : undefined,
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#070811",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body><StagingBanner /><DevTools />{children}</body>
    </html>
  );
}
