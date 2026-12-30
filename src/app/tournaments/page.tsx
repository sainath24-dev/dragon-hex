import type { Metadata } from "next";
import { TournamentsHub } from "@/components/tournaments-hub";
import { normalizeLobby } from "@/lib/lobbies";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tournaments, Scrims & Champion Rush",
  description:
    "Browse admin-run tournaments, BR/CS daily scrims (Squad/Duo/Solo), and Champion Rush lobbies with simple 1-step registration.",
};

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const db = await readDb();

  const cards = db.tournaments.map((t) => ({
    id: t.id,
    slug: t.slug,
    title: t.title,
    subtitle: t.subtitle,
    tier: t.tier,
    format: t.format,
    status: t.status,
    isLive: t.isLive,
    entryFeeInr: t.entryFeeInr,
    prizePoolInr: t.prizePoolInr,
    maxSlots: t.maxSlots,
    registeredCount: t.registeredTeamIds.length,
    startAt: t.startAt,
    coverImage: t.coverImage,
  }));

  const lobbies = db.scrimSlots.map(normalizeLobby);
  const initialTab =
    sp.tab === "scrims"
      ? "SCRIMS"
      : sp.tab === "champion-rush"
      ? "CHAMPION_RUSH"
      : "TOURNAMENTS";

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] bg-[#fcfbfc] py-16">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ EVENTS ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Tournaments</h1>
          <p className="mt-3 max-w-[520px] text-[17px] leading-[26px] text-[#74717a]">
            Switch between Tournaments, Scrims, and Champion Rush below.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1170px] px-4 py-14 sm:px-6">
        <TournamentsHub tournaments={cards} lobbies={lobbies} initialTab={initialTab} />
      </section>
    </div>
  );
}
