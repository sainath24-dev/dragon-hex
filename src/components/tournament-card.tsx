import Link from "next/link";
import { ArrowUpRight, Calendar } from "lucide-react";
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
  const pct = Math.min(100, Math.round((tournament.registeredCount / tournament.maxSlots) * 100));
  const isLive = tournament.isLive || tournament.status === "LIVE";

  return (
    <Link
      href={isLive ? `/live/${tournament.slug}` : `/tournaments/${tournament.slug}`}
      className={`group flex flex-col bg-[#fcfbfc] transition-colors ${
        isLive ? "brand-gradient-border" : "border border-[#d1d0d3] hover:border-[#18171d]"
      }`}
    >
      <div className="relative aspect-[16/9] overflow-hidden border-b border-[#d1d0d3] bg-[#18171d]">
        <img
          src={tournament.coverImage}
          alt={tournament.title}
          className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3.5 top-3.5">
          {isLive ? (
            <span className="badge-promo">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e53c97] animate-live-dot" />
              Live
            </span>
          ) : (
            <span className="badge-pill">{tournament.status}</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase text-[#74717a]">
              {tournament.format} · {tournament.tier}
            </p>
            <h3 className="mt-1.5 text-[21px] font-[660] leading-[26px] tracking-[-0.02em] text-[#18171d] transition-colors group-hover:text-[#7759c2]">
              {tournament.title}
            </h3>
          </div>
          <ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-[#74717a] transition-colors group-hover:text-[#7759c2]" />
        </div>

        <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[12px] text-[#74717a]">
          <Calendar className="h-3.5 w-3.5 text-[#fc6d26]" />
          {formatDateTimeIst(tournament.startAt)}
        </p>

        <div className="mt-auto pt-5">
          <div className="grid grid-cols-3 gap-2 border-t border-[#e8e7eb] pt-4">
            <div>
              <span className="block font-mono text-[10px] uppercase text-[#74717a]">Prize</span>
              <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#18171d] tabular-nums">
                {formatInr(tournament.prizePoolInr)}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase text-[#74717a]">Entry</span>
              <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#18171d]">
                {tournament.entryFeeInr === 0 ? "Free" : formatInr(tournament.entryFeeInr)}
              </span>
            </div>
            <div className="text-right">
              <span className="block font-mono text-[10px] uppercase text-[#74717a]">Slots</span>
              <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#18171d] tabular-nums">
                {tournament.registeredCount}/{tournament.maxSlots}
              </span>
            </div>
          </div>
          <div className="mt-3 h-[2px] w-full bg-[#e8e7eb]">
            <div className="h-full bg-[#18171d]" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
    </Link>
  );
}
