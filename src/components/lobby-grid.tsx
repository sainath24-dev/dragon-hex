"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, MapPin, ShieldCheck, Users, X, Zap } from "lucide-react";
import { EasyRegisterModal, type EasyRegisterTarget } from "./easy-register-modal";
import { formatInr } from "@/lib/client-api";
import type { NormalizedLobby } from "@/lib/lobbies";

export function LobbyGrid({
  initialSlots,
  category,
}: {
  initialSlots: NormalizedLobby[];
  category: "SCRIMS" | "CHAMPION_RUSH" | "ALL";
}) {
  const [slots, setSlots] = useState<NormalizedLobby[]>(initialSlots);
  const [formatFilter, setFormatFilter] = useState<"ALL" | "SQUAD" | "DUO" | "SOLO">("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | "BR" | "CS">("ALL");
  const [registerTarget, setRegisterTarget] = useState<EasyRegisterTarget | null>(null);
  const [detailSlot, setDetailSlot] = useState<NormalizedLobby | null>(null);

  const refreshSlots = async () => {
    const qs = category !== "ALL" ? `?category=${category}` : "";
    const res = await fetch(`/api/scrims${qs}`, { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { slots: NormalizedLobby[] };
      setSlots(json.slots);
    }
  };

  const filtered = useMemo(() => {
    return slots.filter((s) => {
      if (category !== "ALL" && s.category !== category) return false;
      if (formatFilter !== "ALL" && s.format !== formatFilter) return false;
      if (modeFilter !== "ALL" && s.gameMode !== modeFilter) return false;
      return true;
    });
  }, [slots, category, formatFilter, modeFilter]);

  const isRush = category === "CHAMPION_RUSH";

  const openRegister = (slot: NormalizedLobby) => {
    setDetailSlot(null);
    setRegisterTarget({
      kind: "LOBBY",
      idOrSlug: slot.id,
      title: slot.title,
      format: slot.format,
      gameMode: slot.gameMode,
      subtitle: `${slot.dateLabel} · ${slot.timeIst} IST`,
    });
  };

  return (
    <div className="space-y-8">
      {/* Simple 2-Group Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d1d0d3] pb-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "SQUAD", "DUO", "SOLO"] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormatFilter(fmt)}
              className={`h-[38px] rounded-[4px] px-4 text-[14px] font-[600] transition ${
                formatFilter === fmt
                  ? "bg-[#18171d] text-[#fcfbfc]"
                  : "border border-[#d1d0d3] bg-[#fcfbfc] text-[#74717a] hover:text-[#18171d]"
              }`}
            >
              {fmt === "ALL" ? "All" : fmt[0] + fmt.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "All Modes" },
              { key: "BR", label: "BR" },
              { key: "CS", label: "CS" },
            ] as const
          ).map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setModeFilter(m.key)}
              className={`h-[38px] rounded-[4px] px-3.5 font-mono text-[12px] font-medium transition ${
                modeFilter === m.key
                  ? "bg-[#18171d] text-[#fcfbfc]"
                  : "border border-[#d1d0d3] bg-[#fcfbfc] text-[#74717a] hover:text-[#18171d]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clean, Spacious Cards */}
      {filtered.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((slot) => {
            const pct = Math.min(100, Math.round((slot.bookedCount / slot.maxSlots) * 100));
            const isFull = slot.bookedCount >= slot.maxSlots || slot.status === "FULL";
            const isLive = slot.status === "LIVE";
            const isClosed = slot.status === "COMPLETED";

            return (
              <article
                key={slot.id}
                className={`flex flex-col overflow-hidden bg-[#fcfbfc] transition-colors ${
                  isLive ? "brand-gradient-border" : "border border-[#d1d0d3] hover:border-[#18171d]"
                }`}
              >
                {slot.coverImage && (
                  <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#d1d0d3] bg-[#18171d]">
                    <img
                      src={slot.coverImage}
                      alt={slot.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                {/* Row 1: Quiet Metadata + Status */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#74717a]">
                    {slot.gameMode} · {slot.format} · {slot.tier}
                  </span>
                  {isLive ? (
                    <span className="badge-promo !h-[22px] !text-[11px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e53c97] animate-live-dot" />
                      Live
                    </span>
                  ) : isFull ? (
                    <span className="font-mono text-[11px] uppercase text-[#e53c97]">Full</span>
                  ) : (
                    <span className="font-mono text-[11px] uppercase text-[#74717a]">
                      {slot.status}
                    </span>
                  )}
                </div>

                {/* Row 2: Title & Time */}
                <h3 className="mt-3 text-[21px] font-[660] leading-[26px] tracking-[-0.02em] text-[#18171d]">
                  {slot.title}
                </h3>
                <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[12px] text-[#74717a]">
                  <Clock className="h-3.5 w-3.5 text-[#fc6d26]" />
                  {slot.timeIst} IST · {slot.dateLabel}
                </p>

                {/* Optional Rush Target Pill */}
                {slot.category === "CHAMPION_RUSH" && (
                  <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#fcdfd2] px-3 py-1 font-mono text-[11px] font-medium text-[#18171d]">
                    <Zap className="h-3 w-3 text-[#fc6d26]" />
                    Target: {slot.rushTargetPts || 110} PTS
                  </p>
                )}

                {/* Row 3: 3 Clean Numbers */}
                <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#e8e7eb] pt-4">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#74717a]">
                      Entry
                    </span>
                    <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#18171d]">
                      {slot.entryFeeInr === 0 ? "Free" : formatInr(slot.entryFeeInr)}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#74717a]">
                      Prize
                    </span>
                    <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#18171d] tabular-nums">
                      {formatInr(slot.prizePoolInr)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono text-[10px] uppercase text-[#74717a]">
                      Slots
                    </span>
                    <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#18171d] tabular-nums">
                      {slot.bookedCount}/{slot.maxSlots}
                    </span>
                  </div>
                </div>

                {/* Thin Progress Hairline */}
                <div className="mt-3 h-[2px] w-full bg-[#e8e7eb]">
                  <div className="h-full bg-[#18171d]" style={{ width: `${pct}%` }} />
                </div>

                {/* Row 4: Actions (Primary + Details) */}
                <div className="mt-6 flex items-center gap-3 pt-1">
                  {isLive && slot.tournamentSlug ? (
                    <Link
                      href={`/live/${slot.tournamentSlug}`}
                      className="btn-primary !h-[42px] flex-1 !text-[14px]"
                    >
                      Watch live
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={isFull || isClosed}
                      onClick={() => openRegister(slot)}
                      className="btn-primary !h-[42px] flex-1 !text-[14px]"
                    >
                      {isClosed ? "Ended" : isFull ? "Full" : "Register"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailSlot(slot)}
                    className="btn-outline !h-[42px] !px-4 !text-[14px]"
                  >
                    Details
                  </button>
                </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="border border-[#d1d0d3] bg-[#f2f1f5] px-6 py-16 text-center">
          <p className="text-[16px] font-[660] text-[#18171d]">
            {isRush ? "No Champion Rush lobbies yet" : "No scrims match this filter"}
          </p>
          <p className="mt-1 text-[14px] text-[#74717a]">
            Try switching filters or check back later.
          </p>
        </div>
      )}

      {/* Minimal 1-Line Fair-Play Note */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d1d0d3] pt-5 text-[13px] text-[#74717a]">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#fc6d26]" />
          Mobile only · No emulators or hacks · Keep POV ready when asked.
        </span>
        <Link href="/legal/anti-cheat" className="text-[#7759c2] underline underline-offset-4">
          Fair play rules
        </Link>
      </div>

      {/* CLEAN DETAILS MODAL (Keeps cards uncluttered!) */}
      {detailSlot && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#18171d]/80 p-3 backdrop-blur-sm sm:p-4">
          <div className="shadow-spotlight relative max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d]">
            <div className="flex items-start justify-between gap-4 border-b border-[#d1d0d3] bg-[#f2f1f5] px-6 py-4">
              <div>
                <p className="font-mono text-[11px] uppercase text-[#74717a]">
                  [ {detailSlot.gameMode} · {detailSlot.format} · {detailSlot.tier} ]
                </p>
                <h2 className="type-h4 mt-1 text-[#18171d]">{detailSlot.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailSlot(null)}
                className="rounded-[4px] border border-[#d1d0d3] bg-[#fcfbfc] p-1.5 text-[#18171d] hover:bg-[#e8e7eb]"
                aria-label="Close details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6 text-[14px]">
              {detailSlot.coverImage && (
                <div className="aspect-[16/9] w-full overflow-hidden border border-[#d1d0d3] bg-[#18171d]">
                  <img
                    src={detailSlot.coverImage}
                    alt={detailSlot.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-[#18171d]">
                  <Calendar className="h-4 w-4 text-[#fc6d26]" />
                  <span>{detailSlot.dateLabel}</span>
                </div>
                <div className="flex items-center gap-2 text-[#18171d]">
                  <Clock className="h-4 w-4 text-[#fc6d26]" />
                  <span>{detailSlot.timeIst} IST</span>
                </div>
                <div className="flex items-center gap-2 text-[#18171d]">
                  <MapPin className="h-4 w-4 text-[#fc6d26]" />
                  <span>{detailSlot.mapRotation.join(", ")}</span>
                </div>
                <div className="flex items-center gap-2 text-[#18171d]">
                  <Users className="h-4 w-4 text-[#fc6d26]" />
                  <span>
                    {detailSlot.bookedCount}/{detailSlot.maxSlots} filled
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-px border border-[#d1d0d3] bg-[#d1d0d3] text-center">
                <div className="bg-[#fcfbfc] p-3">
                  <p className="font-mono text-[10px] uppercase text-[#74717a]">
                    {detailSlot.gameMode === "CS" ? "Rounds" : "Matches"}
                  </p>
                  <p className="mt-1 font-mono text-[16px] font-medium text-[#18171d]">
                    {detailSlot.matchesCount}
                  </p>
                </div>
                <div className="bg-[#fcfbfc] p-3">
                  <p className="font-mono text-[10px] uppercase text-[#74717a]">Gun Attr</p>
                  <p className="mt-1 font-mono text-[16px] font-medium text-[#18171d]">
                    {detailSlot.gunAttributes}
                  </p>
                </div>
                <div className="bg-[#fcfbfc] p-3">
                  <p className="font-mono text-[10px] uppercase text-[#74717a]">Skills</p>
                  <p className="mt-1 font-mono text-[16px] font-medium text-[#18171d]">
                    {detailSlot.characterSkills}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#e8e7eb] pt-4 text-[13px] leading-6 text-[#74717a]">
                <p>
                  <strong className="text-[#18171d]">Loadout:</strong> {detailSlot.loadout}
                </p>
                <p>
                  <strong className="text-[#18171d]">Room ID:</strong> {detailSlot.roomReleaseNote}
                </p>
                <p>
                  <strong className="text-[#18171d]">Rules:</strong> {detailSlot.rulesSummary}
                </p>
                {detailSlot.rushTargetPts && (
                  <p>
                    <strong className="text-[#18171d]">Rush Target:</strong>{" "}
                    {detailSlot.rushTargetPts} PTS
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                {detailSlot.status === "LIVE" && detailSlot.tournamentSlug ? (
                  <Link
                    href={`/live/${detailSlot.tournamentSlug}`}
                    className="btn-primary flex-1"
                  >
                    Watch live
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={
                      detailSlot.bookedCount >= detailSlot.maxSlots ||
                      detailSlot.status === "FULL" ||
                      detailSlot.status === "COMPLETED"
                    }
                    onClick={() => openRegister(detailSlot)}
                    className="btn-primary flex-1"
                  >
                    Register now
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailSlot(null)}
                  className="btn-outline"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <EasyRegisterModal
        target={registerTarget}
        open={Boolean(registerTarget)}
        onClose={() => setRegisterTarget(null)}
        onSuccess={refreshSlots}
      />
    </div>
  );
}
