import type { Metadata } from "next";
import { StudioMotion } from "@/components/StudioMotion";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pixel Paradise AI Studio — Create Stories. Bring Characters to Life.",
  description:
    "Full-stack AI cartoon and photorealistic video creation studio with Story Creator, Character Bible, Image/Video AI adapters, English & Telugu Voice Studio, Lip-Sync, Scene Editor, and FFmpeg MP4 export.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#07091a] text-slate-100 antialiased relative overflow-x-hidden">
        <StudioMotion />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
