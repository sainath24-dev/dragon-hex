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
    <div className="bg-[#08080c] text-[#f4f5f8]">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#090a10] py-16 sm:py-20">
        <img
          src="/images/stage-blood-samurai.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-48"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08080c] via-[#08080c]/72 to-[#08080c]/60"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <p className="type-eyebrow inline-flex items-center gap-2 text-[#ff3b1f]">
            <span className="h-2 w-2 rounded-full bg-[#ff3b1f] animate-live-dot" />
            LIVE STREAMS
          </p>
          <h1 className="type-h1 mt-2 text-white">Live Matches</h1>
          <p className="mt-3 max-w-[600px] font-hud text-[18px] font-semibold text-[#cbd5e1]">
            Watch live streams with real-time auto-updating points tables.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        {broadcasts.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {broadcasts.map((t) => {
              const leader = getTournamentStandings(db, t)[0];
              return (
                <div
                  key={t.id}
                  className={`flex flex-col bg-[#0c0d14] ${
                    t.isLive ? "brand-gradient-border" : "border border-white/12"
                  }`}
                >
                  <div className="relative aspect-[16/9] border-b border-white/12 bg-[#090a10]">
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
                    <h2 className="type-h3 text-[#f4f5f8]">{t.title}</h2>
                    <p className="mt-2 font-mono text-[12px] text-[#9aa0b4]">
                      {formatInr(t.prizePoolInr)} Prize Pool
                      {leader ? ` · Leader: ${leader.teamName} (${leader.totalPts} pts)` : ""}
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-4">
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
          <div className="flex flex-col items-start justify-between gap-4 border border-white/12 bg-[#141622] p-10 sm:flex-row sm:items-center">
            <div>
              <p className="text-[18px] font-[660] text-[#f4f5f8]">No live streams right now</p>
              <p className="mt-1 text-[14px] text-[#9aa0b4]">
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
