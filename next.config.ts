import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["msedge-tts", "ws"],
  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: process.env.DISABLE_IMAGE_OPT === "true",
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
};

export default nextConfig;
