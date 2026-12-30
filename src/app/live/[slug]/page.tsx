import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveWatchClient } from "@/components/live-watch-client";
import { getTournamentStandings, readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const t = (await readDb()).tournaments.find((x) => x.slug === slug);
  if (!t) return { title: "Broadcast Not Found" };
  return {
    title: `LIVE: ${t.title} — Real-Time Points Table`,
    description: `Watch ${t.title} live with automated FFWS placement & kill points standings.`,
  };
}

export default async function LiveWatchPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readDb();
  const t = db.tournaments.find((x) => x.slug === slug);
  if (!t) notFound();

  const standings = getTournamentStandings(db, t);
  return (
    <LiveWatchClient
      tournament={{
        slug: t.slug,
        title: t.title,
        subtitle: t.subtitle,
        coverImage: t.coverImage,
        isLive: t.isLive,
        streamUrl: t.streamUrl,
        activeMatchNumber: t.activeMatchNumber,
        feed: t.feed,
        booyahBanner: t.booyahBanner ?? null,
      }}
      initialStandings={standings}
    />
  );
}
