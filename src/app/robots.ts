import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/scrims", "/tournaments", "/leaderboard", "/live", "/players", "/app", "/legal/"],
        disallow: ["/admin", "/dashboard", "/api/", "/live/*/overlay"],
      },
    ],
    sitemap: `${SITE_CONFIG.domain}/sitemap.xml`,
  };
}
