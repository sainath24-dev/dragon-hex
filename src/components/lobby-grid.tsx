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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "SQUAD", "DUO", "SOLO"] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormatFilter(fmt)}
              className={`h-[38px] rounded-[4px] px-4 text-[14px] font-[600] transition ${
                formatFilter === fmt
                  ? "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
                  : "border border-white/12 bg-[#11131a] text-[#b8c0d4] hover:text-white"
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
                  ? "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
                  : "border border-white/12 bg-[#11131a] text-[#b8c0d4] hover:text-white"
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
                className={`flex flex-col overflow-hidden bg-[#11131a] transition-colors ${
                  isLive ? "brand-gradient-border" : "border border-white/12 hover:border-[#38bdf8]/60"
                }`}
              >
                {slot.coverImage && (
                  <div className="aspect-[16/9] w-full overflow-hidden border-b border-white/12 bg-[#151821]">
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
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#b8c0d4]">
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
                    <span className="font-mono text-[11px] uppercase text-[#b8c0d4]">
                      {slot.status}
                    </span>
                  )}
                </div>

                {/* Row 2: Title & Time */}
                <h3 className="mt-3 text-[21px] font-[660] leading-[26px] tracking-[-0.02em] text-[#f4f5f8]">
                  {slot.title}
                </h3>
                <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[12px] text-[#b8c0d4]">
                  <Clock className="h-3.5 w-3.5 text-[#ff6a00]" />
                  {slot.timeIst} IST · {slot.dateLabel}
                </p>

                {/* Optional Rush Target Pill */}
                {slot.category === "CHAMPION_RUSH" && (
                  <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#ff3b1f]/20 px-3 py-1 font-mono text-[11px] font-medium text-[#f4f5f8]">
                    <Zap className="h-3 w-3 text-[#ff6a00]" />
                    Target: {slot.rushTargetPts || 110} PTS
                  </p>
                )}

                {/* Row 3: 3 Clean Numbers */}
                <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#b8c0d4]">
                      Entry
                    </span>
                    <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#f4f5f8]">
                      {slot.entryFeeInr === 0 ? "Free" : formatInr(slot.entryFeeInr)}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-[#b8c0d4]">
                      Prize
                    </span>
                    <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#f4f5f8] tabular-nums">
                      {formatInr(slot.prizePoolInr)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono text-[10px] uppercase text-[#b8c0d4]">
                      Slots
                    </span>
                    <span className="mt-0.5 block font-mono text-[16px] font-medium text-[#f4f5f8] tabular-nums">
                      {slot.bookedCount}/{slot.maxSlots}
                    </span>
                  </div>
                </div>

                {/* Thin Progress Hairline */}
                <div className="mt-3 h-[2px] w-full bg-[#242938]">
                  <div className="h-full bg-[#151821]" style={{ width: `${pct}%` }} />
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
        <div className="border border-white/12 bg-[#1c202c] px-6 py-16 text-center">
          <p className="text-[16px] font-[660] text-[#f4f5f8]">
            {isRush ? "No Champion Rush lobbies yet" : "No scrims match this filter"}
          </p>
          <p className="mt-1 text-[14px] text-[#b8c0d4]">
            Try switching filters or check back later.
          </p>
        </div>
      )}

      {/* Minimal 1-Line Fair-Play Note */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-5 text-[13px] text-[#b8c0d4]">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#ff6a00]" />
          Mobile only · No emulators or hacks · Keep POV ready when asked.
        </span>
        <Link href="/legal/anti-cheat" className="text-[#38bdf8] underline underline-offset-4">
          Fair play rules
        </Link>
      </div>

      {/* CLEAN DETAILS MODAL (Keeps cards uncluttered!) */}
      {detailSlot && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#151821]/80 p-3 backdrop-blur-sm sm:p-4">
          <div className="shadow-spotlight relative max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-white/12 bg-[#11131a] text-[#f4f5f8]">
            <div className="flex items-start justify-between gap-4 border-b border-white/12 bg-[#1c202c] px-6 py-4">
              <div>
                <p className="font-mono text-[11px] uppercase text-[#b8c0d4]">
                  [ {detailSlot.gameMode} · {detailSlot.format} · {detailSlot.tier} ]
                </p>
                <h2 className="type-h4 mt-1 text-[#f4f5f8]">{detailSlot.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailSlot(null)}
                className="rounded-[4px] border border-white/12 bg-[#11131a] p-1.5 text-[#f4f5f8] hover:bg-[#242938]"
                aria-label="Close details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 p-6 text-[14px]">
              {detailSlot.coverImage && (
                <div className="aspect-[16/9] w-full overflow-hidden border border-white/12 bg-[#151821]">
                  <img
                    src={detailSlot.coverImage}
                    alt={detailSlot.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-[#f4f5f8]">
                  <Calendar className="h-4 w-4 text-[#ff6a00]" />
                  <span>{detailSlot.dateLabel}</span>
                </div>
                <div className="flex items-center gap-2 text-[#f4f5f8]">
                  <Clock className="h-4 w-4 text-[#ff6a00]" />
                  <span>{detailSlot.timeIst} IST</span>
                </div>
                <div className="flex items-center gap-2 text-[#f4f5f8]">
                  <MapPin className="h-4 w-4 text-[#ff6a00]" />
                  <span>{detailSlot.mapRotation.join(", ")}</span>
                </div>
                <div className="flex items-center gap-2 text-[#f4f5f8]">
                  <Users className="h-4 w-4 text-[#ff6a00]" />
                  <span>
                    {detailSlot.bookedCount}/{detailSlot.maxSlots} filled
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-px border border-white/12 bg-white/10 text-center">
                <div className="bg-[#11131a] p-3">
                  <p className="font-mono text-[10px] uppercase text-[#b8c0d4]">
                    {detailSlot.gameMode === "CS" ? "Rounds" : "Matches"}
                  </p>
                  <p className="mt-1 font-mono text-[16px] font-medium text-[#f4f5f8]">
                    {detailSlot.matchesCount}
                  </p>
                </div>
                <div className="bg-[#11131a] p-3">
                  <p className="font-mono text-[10px] uppercase text-[#b8c0d4]">Gun Attr</p>
                  <p className="mt-1 font-mono text-[16px] font-medium text-[#f4f5f8]">
                    {detailSlot.gunAttributes}
                  </p>
                </div>
                <div className="bg-[#11131a] p-3">
                  <p className="font-mono text-[10px] uppercase text-[#b8c0d4]">Skills</p>
                  <p className="mt-1 font-mono text-[16px] font-medium text-[#f4f5f8]">
                    {detailSlot.characterSkills}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-4 text-[13px] leading-6 text-[#b8c0d4]">
                <p>
                  <strong className="text-[#f4f5f8]">Loadout:</strong> {detailSlot.loadout}
                </p>
                <p>
                  <strong className="text-[#f4f5f8]">Room ID:</strong> {detailSlot.roomReleaseNote}
                </p>
                <p>
                  <strong className="text-[#f4f5f8]">Rules:</strong> {detailSlot.rulesSummary}
                </p>
                {detailSlot.rushTargetPts && (
                  <p>
                    <strong className="text-[#f4f5f8]">Rush Target:</strong>{" "}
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
