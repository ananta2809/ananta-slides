import type { MetadataRoute } from "next";
const BASE = "https://slides.anantatrade.com";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent:"*", allow:["/"],
              disallow:["/api/","/pay/return/"] }],
    sitemap: `${BASE}/sitemap.xml`,
    host:    BASE,
  };
}
