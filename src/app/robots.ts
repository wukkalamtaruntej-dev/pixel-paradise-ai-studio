import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://pixel-paradise-ai-studio.onrender.com").replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/voices", "/pricing", "/faq", "/about", "/contact", "/privacy", "/terms"],
        disallow: ["/api/", "/dashboard", "/settings", "/studio/", "/projects/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
