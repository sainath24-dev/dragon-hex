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
      glowColor={isLive ? "rgba(255, 59, 31, 0.34)" : "rgba(0, 210, 255, 0.25)"}
      tilt={5}
      className={`aaa-chamfer flex flex-col bg-[#10111a] transition-colors ${
        isLive ? "brand-gradient-border" : "border border-white/12 hover:border-[#00d2ff]/60"
      }`}
    >
      <Link
        href={isLive ? `/live/${tournament.slug}` : `/tournaments/${tournament.slug}`}
        className="group flex h-full flex-col"
      >
        <div className="relative aspect-[16/9] overflow-hidden border-b border-white/10 bg-[#08080c]">
          <img
            src={tournament.coverImage}
            alt={tournament.title}
            className="h-full w-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#10111a] via-transparent to-[#08080c]/30" />
          <div className="absolute left-3.5 top-3.5">
            {isLive ? (
              <span className="badge-promo">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-live-dot" />
                Live
              </span>
            ) : (
              <span className="badge-pill text-[#7de7ff]">{tournament.status}</span>
            )}
          </div>
          <span className="absolute bottom-2.5 right-3 font-hud text-[11px] font-bold uppercase tracking-[0.18em] text-white/85">
            {tournament.format} · {tournament.tier}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-6">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-[28px] font-black uppercase leading-[0.96] tracking-[0.02em] text-white transition-colors group-hover:text-[#00d2ff]">
              {tournament.title}
            </h3>
            <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-[#9aa0b4] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#00d2ff]" />
          </div>

          <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-[#9aa0b4]">
            <Calendar className="h-3.5 w-3.5 text-[#ff6a00]" />
            {formatDateTimeIst(tournament.startAt)}
          </p>

          <div className="mt-auto pt-5">
            <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
              <div>
                <span className="block font-hud text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aa0b4]">
                  Prize
                </span>
                <span className="mt-0.5 block font-display text-[24px] font-black leading-none text-[#ffc107] tabular-nums">
                  {formatInr(tournament.prizePoolInr)}
                </span>
              </div>
              <div>
                <span className="block font-hud text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aa0b4]">
                  Entry
                </span>
                <span className="mt-0.5 block font-display text-[24px] font-black leading-none text-white">
                  {tournament.entryFeeInr === 0 ? "FREE" : formatInr(tournament.entryFeeInr)}
                </span>
              </div>
              <div className="text-right">
                <span className="block font-hud text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aa0b4]">
                  Slots
                </span>
                <span className="mt-0.5 block font-display text-[24px] font-black leading-none text-[#00d2ff] tabular-nums">
                  {tournament.registeredCount}/{tournament.maxSlots}
                </span>
              </div>
            </div>
            <div className="mt-3 h-[3px] w-full overflow-hidden bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#ff3b1f] via-[#ffc107] to-[#00d2ff] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </Link>
    </SpotlightCard>
  );
}
