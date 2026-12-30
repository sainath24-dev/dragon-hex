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
    <div className="bg-[#08080c] text-[#f4f5f8]">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#090a10] py-16 sm:py-20">
        <img
          src="/images/stage-ffws-fire.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-38"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08080c] via-[#08080c]/75 to-[#08080c]/60"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#ff6a00]">// EVENTS</p>
          <h1 className="type-h1 mt-2 text-white">Tournaments</h1>
          <p className="mt-3 max-w-[540px] font-hud text-[18px] font-semibold text-[#cbd5e1]">
            Admin-run tournaments, daily scrims, and Champion Rush lobbies.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <TournamentsHub tournaments={cards} lobbies={lobbies} initialTab={initialTab} />
      </section>
    </div>
  );
}
