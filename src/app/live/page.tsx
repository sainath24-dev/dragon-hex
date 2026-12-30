import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatInr } from "@/lib/client-api";
import { getTournamentStandings, readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live Broadcast Hub",
  description:
    "Watch live Free Fire streams paired with real-time auto-updating FFWS points tables and OBS overlays.",
};

export default async function LiveHubPage() {
  const db = await readDb();
  const broadcasts = db.tournaments.filter((t) => t.isLive || t.status === "LIVE" || t.streamUrl);

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] bg-[#fcfbfc] py-16">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ LIVE STREAMS ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Live broadcasts &amp; standings</h1>
          <p className="mt-4 max-w-[620px] text-[18px] leading-[26px] text-[#74717a]">
            Watch live streams with real-time updating points tables and match standings.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1170px] px-4 py-14 sm:px-6">
        {broadcasts.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {broadcasts.map((t) => {
              const leader = getTournamentStandings(db, t)[0];
              return (
                <div
                  key={t.id}
                  className={`flex flex-col bg-[#fcfbfc] ${
                    t.isLive ? "brand-gradient-border" : "border border-[#d1d0d3]"
                  }`}
                >
                  <div className="relative aspect-[16/9] border-b border-[#d1d0d3] bg-[#18171d]">
                    <img
                      src={t.coverImage}
                      alt={t.title}
                      className="h-full w-full object-cover opacity-75"
                    />
                    <div className="absolute left-4 top-4">
                      {t.isLive ? (
                        <span className="badge-promo">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#e53c97] animate-live-dot" />
                          On Air · M{t.activeMatchNumber}
                        </span>
                      ) : (
                        <span className="badge-pill">Replay Archive</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="type-h3 text-[#18171d]">{t.title}</h2>
                    <p className="mt-2 font-mono text-[12px] text-[#74717a]">
                      {formatInr(t.prizePoolInr)} Prize Pool
                      {leader ? ` · Leader: ${leader.teamName} (${leader.totalPts} pts)` : ""}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#e8e7eb] pt-4">
                      <Link href={`/live/${t.slug}`} className="btn-primary !h-[42px] !text-[14px]">
                        Watch &amp; track <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-start justify-between gap-4 border border-[#d1d0d3] bg-[#f2f1f5] p-10 sm:flex-row sm:items-center">
            <div>
              <p className="text-[18px] font-[660] text-[#18171d]">No live streams right now</p>
              <p className="mt-1 text-[14px] text-[#74717a]">
                Live streams appear here once a tournament goes on air.
              </p>
            </div>
            <Link href="/tournaments" className="btn-primary">
              Browse tournaments
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
