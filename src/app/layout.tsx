import type { Metadata } from "next";
import { ColdStartBanner } from "@/components/ColdStartBanner";
import { StudioMotion } from "@/components/StudioMotion";
import "./globals.css";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://pixel-paradise-ai-studio.onrender.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Pixel Paradise AI Studio — Free AI Cartoon & Telugu Video Maker",
    template: "%s | Pixel Paradise AI Studio",
  },
  description:
    "Turn one script into a family-safe animated video with English or Telugu voices and real FFmpeg MP4 export. Free ₹0 mode available.",
  openGraph: {
    title: "Pixel Paradise AI Studio — Free AI Cartoon & Telugu Video Maker",
    description:
      "Turn one script into a family-safe animated video with English or Telugu voices and real FFmpeg MP4 export.",
    type: "website",
    siteName: "Pixel Paradise AI Studio",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Pixel Paradise AI Studio",
    description:
      "Turn one script into a family-safe animated video with English or Telugu voices and real FFmpeg MP4 export.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#07091a] text-slate-100 antialiased relative overflow-x-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-violet-600 focus:text-white focus:text-sm focus:font-bold focus:outline-none focus:ring-2 focus:ring-cyan-300"
        >
          Skip to main content
        </a>
        <StudioMotion />
        <ColdStartBanner />
        <div id="main-content" className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
