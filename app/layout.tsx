import type { Metadata, Viewport } from "next";
import DevTools from "@/components/DevTools";
import "./globals.css";

export const metadata: Metadata = {
  title: "Afterglow",
  description: "A private-first creator platform for posts, private replies, Public Answers, clips, and live moments.",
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
      <body><DevTools />{children}</body>
    </html>
  );
}
