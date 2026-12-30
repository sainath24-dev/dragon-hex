import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/site-config";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await readDb();
  const base = SITE_CONFIG.domain.replace(/\/$/, "");

  const staticRoutes = [
    "",
    "/scrims",
    "/tournaments",
    "/leaderboard",
    "/match-explorer",
    "/live",
    "/players",
    "/voice",
    "/app",
    "/legal/terms",
    "/legal/privacy",
    "/legal/refund-policy",
    "/legal/anti-cheat",
    "/legal/licensing-compliance",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/live" ? ("hourly" as const) : ("weekly" as const),
    priority: route === "" ? 1 : route === "/tournaments" || route === "/live" ? 0.9 : 0.6,
  }));

  const tournamentRoutes = db.tournaments.map((t) => ({
    url: `${base}/tournaments/${t.slug}`,
    lastModified: new Date(t.updatedAt),
    changeFrequency: t.isLive ? ("always" as const) : ("daily" as const),
    priority: t.isLive ? 0.95 : 0.8,
  }));

  return [...staticRoutes, ...tournamentRoutes];
}
