"use client";

import Link from "next/link";
import { ArrowUpRight, Calendar } from "lucide-react";
import { SpotlightCard } from "./aaa-fx";
import { formatDateTimeIst, formatInr } from "@/lib/client-api";

export interface TournamentSummaryCard {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  tier: string;
  format: string;
  status: string;
  isLive: boolean;
  entryFeeInr: number;
  prizePoolInr: number;
  maxSlots: number;
  registeredCount: number;
  startAt: string;
  coverImage: string;
}

export function TournamentCard({ tournament }: { tournament: TournamentSummaryCard }) {
  const pct = Math.min(100, Math.round((tournament.registeredCount / Math.max(1, tournament.maxSlots)) * 100));
  const isLive = tournament.isLive || tournament.status === "LIVE";

  return (
    <SpotlightCard
      glowColor="rgba(56, 189, 248, 0.14)"
      tilt={2}
      className={`flex flex-col bg-[#1c202c] transition-colors ${
        isLive ? "brand-gradient-border" : "border border-white/12 hover:border-[#38bdf8]/60"
      }`}
    >
      <Link
        href={isLive ? `/live/${tournament.slug}` : `/tournaments/${tournament.slug}`}
        className="group flex h-full flex-col"
      >
        <div className="relative aspect-[16/9] overflow-hidden border-b border-white/10 bg-[#151821]">
          <img
            src={tournament.coverImage}
            alt={tournament.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute left-3.5 top-3.5">
            {isLive ? (
              <span className="badge-promo">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-live-dot" />
                Live
              </span>
            ) : (
              <span className="badge-pill">{tournament.status}</span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#b8c0d4]">
                {tournament.format} · {tournament.tier}
              </p>
              <h3 className="mt-1.5 text-[19px] font-bold leading-snug text-white transition-colors group-hover:text-[#38bdf8]">
                {tournament.title}
              </h3>
            </div>
            <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-[#b8c0d4] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#38bdf8]" />
          </div>

          <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[12px] text-[#b8c0d4]">
            <Calendar className="h-3.5 w-3.5 text-[#ff6b4a]" />
            {formatDateTimeIst(tournament.startAt)}
          </p>

          <div className="mt-auto pt-5">
            <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#b8c0d4]">Prize</span>
                <span className="mt-0.5 block font-mono text-[15px] font-semibold text-[#fbbf24] tabular-nums">
                  {formatInr(tournament.prizePoolInr)}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#b8c0d4]">Entry</span>
                <span className="mt-0.5 block font-mono text-[15px] font-semibold text-white">
                  {tournament.entryFeeInr === 0 ? "Free" : formatInr(tournament.entryFeeInr)}
                </span>
              </div>
              <div className="text-right">
                <span className="block font-mono text-[10px] uppercase text-[#b8c0d4]">Slots</span>
                <span className="mt-0.5 block font-mono text-[15px] font-semibold text-[#38bdf8] tabular-nums">
                  {tournament.registeredCount}/{tournament.maxSlots}
                </span>
              </div>
            </div>
            <div className="mt-3 h-[4px] w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#ff4d2e] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </Link>
    </SpotlightCard>
  );
}
