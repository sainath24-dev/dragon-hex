import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_CONFIG.brandName} — Free Fire Tournaments`,
    short_name: SITE_CONFIG.shortName,
    description: SITE_CONFIG.description,
    start_url: "/",
    display: "standalone",
    background_color: "#18171d",
    theme_color: "#18171d",
    icons: [
      {
        src: "/images/dragonhex-logo.jpg",
        sizes: "192x192",
        type: "image/jpeg",
      },
      {
        src: "/images/dragonhex-logo.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}
