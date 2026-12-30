"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Crosshair, Flame, Minus, Radio, Trophy } from "lucide-react";
import type { FeedEvent, StandingRow } from "@/lib/types";
import type { LiveTournamentPayload } from "@/lib/realtime";

interface LivePointsTableProps {
  slug: string;
  initialStandings: StandingRow[];
  initialFeed?: FeedEvent[];
  initialIsLive?: boolean;
  initialActiveMatch?: number;
  initialBooyahBanner?: LiveTournamentPayload["booyahBanner"];
  compact?: boolean;
  showFeed?: boolean;
  theme?: "light" | "dark";
  qualifyTopN?: number;
  rushTargetPts?: number;
  onPayload?: (payload: LiveTournamentPayload) => void;
}

export function LivePointsTable({
  slug,
  initialStandings,
  initialFeed = [],
  initialIsLive = false,
  initialActiveMatch = 1,
  initialBooyahBanner = null,
  compact = false,
  showFeed = true,
  theme = "dark",
  qualifyTopN = 0,
  rushTargetPts = 0,
  onPayload,
}: LivePointsTableProps) {
  const [standings, setStandings] = useState<StandingRow[]>(initialStandings);
  const [feed, setFeed] = useState<FeedEvent[]>(initialFeed);
  const [isLive, setIsLive] = useState(initialIsLive);
  const [activeMatch, setActiveMatch] = useState(initialActiveMatch);
  const [booyahBanner, setBooyahBanner] = useState(initialBooyahBanner);
  const [connected, setConnected] = useState(false);
  const [selectedView, setSelectedView] = useState<"OVERALL" | number>("OVERALL");
  const [lastUpdated, setLastUpdated] = useState<string>("");

  const dark = theme === "dark";

  useEffect(() => {
    const es = new EventSource(`/api/tournaments/${encodeURIComponent(slug)}/stream`);
    es.onopen = () => setConnected(true);
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as LiveTournamentPayload;
        setStandings(payload.standings);
        setFeed(payload.feed);
        setIsLive(payload.isLive);
        setActiveMatch(payload.activeMatchNumber);
        setBooyahBanner(payload.booyahBanner ?? null);
        setLastUpdated(
          new Date(payload.updatedAt).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
        onPayload?.(payload);
      } catch {
        // Ignore malformed frame
      }
    };
    es.onerror = () => setConnected(false);
    return () => {
      es.close();
      setConnected(false);
    };
  }, [slug, onPayload]);

  const matchNumbers = Array.from(
    new Set(standings.flatMap((s) => s.matchBreakdown.map((m) => m.matchNumber)))
  ).sort((a, b) => a - b);

  const displayedRows = (() => {
    const base = compact ? standings.slice(0, 8) : standings;
    if (selectedView === "OVERALL") return base;
    return [...standings]
      .map((row) => {
        const m = row.matchBreakdown.find((b) => b.matchNumber === selectedView);
        if (!m) {
          return { ...row, placementPts: 0, killPts: 0, totalPts: 0, booyahs: 0, lastMatchPlacement: 99 };
        }
        const pPts = Math.max(0, m.points - m.kills);
        return {
          ...row,
          placementPts: pPts,
          killPts: m.kills,
          totalPts: m.points,
          booyahs: m.placement === 1 ? 1 : 0,
          lastMatchPlacement: m.placement,
        };
      })
      .sort((a, b) => b.totalPts - a.totalPts || b.booyahs - a.booyahs || b.killPts - a.killPts)
      .map((row, idx) => ({ ...row, rank: idx + 1 }));
  })();

  const maxPts = Math.max(1, ...displayedRows.map((r) => r.totalPts));
  const top3 = displayedRows.slice(0, 3).filter((r) => r.totalPts > 0);

  const cardBorder = dark
    ? "border-white/12 bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
    : "border-white/12 bg-[#11131a] text-[#f4f5f8]";
  const subBar = dark
    ? "border-white/12 bg-[#1c202c] text-[#c4cbe0]"
    : "border-white/12 bg-[#1c202c] text-[#b8c0d4]";
  const rowDivide = dark ? "divide-[#45424d]/75" : "divide-white/10";
  const textMuted = dark ? "text-[#c4cbe0]" : "text-[#b8c0d4]";

  return (
    <div className="space-y-4">
      {/* Official Broadcast Booyah Lower-Third */}
      <AnimatePresence>
        {booyahBanner && !compact && (
          <motion.div
            key={booyahBanner.triggeredAt}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="grid overflow-hidden border border-white/12 bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white sm:grid-cols-12"
          >
            <div className="dither-card-header flex items-center justify-center gap-2 px-5 py-4 sm:col-span-3">
              <Trophy className="h-6 w-6 text-[#fcfbfc]" />
              <span className="font-mono text-[13px] font-medium uppercase tracking-[0.14em] text-[#fcfbfc]">
                BOOYAH
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:col-span-9">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#c4cbe0]">
                  [ MATCH {booyahBanner.matchNumber} WINNER ]
                </p>
                <p className="mt-0.5 text-[26px] font-[660] leading-tight tracking-[-0.02em] text-[#fcfbfc]">
                  {booyahBanner.teamName}{" "}
                  <span className="font-mono text-[14px] font-normal text-[#c4cbe0]">
                    [{booyahBanner.teamTag}]
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 border border-white/12 bg-[#242938] px-3.5 py-2 font-mono text-[12px] text-[#fcfbfc]">
                <Flame className="h-4 w-4 text-[#ff6a00]" />
                {booyahBanner.kills} ELIMS
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top 3 Broadcast Podium Strip */}
      {!compact && top3.length > 0 && (
        <div className={`grid gap-px border ${dark ? "border-white/12 bg-[#45424d]" : "border-white/12 bg-white/10"} sm:grid-cols-3`}>
          {top3.map((row) => (
            <div
              key={`pod-${row.teamId}`}
              className={`relative overflow-hidden p-4 ${
                dark ? "bg-[#1c202c]" : "bg-[#11131a]"
              }`}
            >
              {row.rank === 1 && (
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px]"
                  style={{
                    backgroundImage: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
                  }}
                />
              )}
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase text-[#c4cbe0]">
                  [ #{String(row.rank).padStart(2, "0")} ]
                </span>
                <span
                  className="h-2.5 w-2.5"
                  style={{ backgroundColor: row.logoAccent }}
                />
              </div>
              <p className={`mt-1.5 truncate text-[18px] font-[660] ${dark ? "text-[#fcfbfc]" : "text-[#f4f5f8]"}`}>
                {row.teamTag}{" "}
                <span className={`text-[13px] font-normal ${textMuted}`}>{row.teamName}</span>
              </p>
              <div className="mt-3 flex items-baseline justify-between font-mono tabular-nums">
                <span className={`text-[24px] font-medium leading-none ${row.rank === 1 ? "brand-gradient-text" : dark ? "text-[#fcfbfc]" : "text-[#f4f5f8]"}`}>
                  {row.totalPts}
                  <span className={`ml-1 text-[10px] font-normal uppercase ${textMuted}`}>PTS</span>
                </span>
                <span className={`text-[11px] ${textMuted}`}>
                  {row.booyahs}W · {row.killPts}K
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Points Table Card */}
      <div className={`overflow-hidden border ${cardBorder}`}>
        {/* Broadcast Gradient Rule */}
        <div
          aria-hidden="true"
          className="h-[3px] w-full"
          style={{
            backgroundImage: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
          }}
        />

        {/* Toolbar */}
        <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-3.5 py-3 sm:px-5 ${subBar}`}>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 font-mono text-[12px] uppercase ${
                dark ? "text-[#fcfbfc]" : "text-[#f4f5f8]"
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 ${
                  isLive
                    ? "text-[#e53c97] animate-live-dot"
                    : connected
                    ? "text-[#38bdf8]"
                    : textMuted
                }`}
              />
              {isLive
                ? `[ LIVE · MATCH ${activeMatch} ]`
                : connected
                ? "[ LIVE SYNC ]"
                : "[ CONNECTING ]"}
            </span>
            {lastUpdated && (
              <span className={`hidden font-mono text-[11px] uppercase sm:inline ${textMuted}`}>
                {lastUpdated}
              </span>
            )}
          </div>

          {!compact && matchNumbers.length > 0 && (
            <div className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedView("OVERALL")}
                className={`rounded-[4px] px-3 py-1.5 text-[12px] font-[600] transition ${
                  selectedView === "OVERALL"
                    ? dark
                      ? "bg-[#11131a] text-[#f4f5f8]"
                      : "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
                    : dark
                    ? "border border-white/12 text-[#c4cbe0] hover:text-[#fcfbfc]"
                    : "border border-white/12 bg-[#11131a] text-[#f4f5f8]"
                }`}
              >
                Overall
              </button>
              {matchNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedView(num)}
                  className={`rounded-[4px] px-2.5 py-1.5 text-[12px] font-[600] transition ${
                    selectedView === num
                      ? dark
                        ? "bg-[#11131a] text-[#f4f5f8]"
                        : "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
                      : dark
                      ? "border border-white/12 text-[#c4cbe0] hover:text-[#fcfbfc]"
                      : "border border-white/12 bg-[#11131a] text-[#f4f5f8]"
                  }`}
                >
                  M{num}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className={`border-b font-mono text-[10px] uppercase tracking-[0.14em] ${subBar}`}>
                <th className="w-20 px-4 py-3">Rank</th>
                <th className="px-4 py-3">Squad</th>
                <th className="px-3 py-3 text-center">M</th>
                <th className="px-3 py-3 text-center">Booyah</th>
                <th className="px-3 py-3 text-center">Place</th>
                <th className="px-3 py-3 text-center">
                  <span className="inline-flex items-center gap-1">
                    <Crosshair className="h-3 w-3 text-[#ff6a00]" /> Kills
                  </span>
                </th>
                <th className="w-36 px-4 py-3 text-right">Total Pts</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${rowDivide}`}>
              {displayedRows.map((row) => {
                const isTop1 = row.rank === 1;
                const isTop3 = row.rank <= 3;
                const share = Math.max(0, Math.min(100, Math.round((row.totalPts / maxPts) * 100)));
                return (
                  <motion.tr
                    key={row.teamId}
                    layout
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    className={
                      dark
                        ? isTop1
                          ? "bg-[#242938]"
                          : "hover:bg-white/[0.04]"
                        : isTop1
                        ? "bg-[#1c202c]"
                        : "hover:bg-[#1c202c]/60"
                    }
                  >
                    <td className="px-4 py-3.5 tabular-nums">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-7 w-8 items-center justify-center font-mono text-[13px] font-medium ${
                            isTop1
                              ? "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white border border-[#fc6d26]"
                              : isTop3
                              ? dark
                                ? "border border-white/12 bg-[#1c202c] text-[#fcfbfc]"
                                : "border border-white/12 bg-[#11131a] text-[#f4f5f8]"
                              : textMuted
                          }`}
                        >
                          {String(row.rank).padStart(2, "0")}
                        </span>
                        {selectedView === "OVERALL" && row.deltaRank > 0 && (
                          <span className="inline-flex items-center font-mono text-[10px] font-medium text-[#38bdf8]">
                            <ArrowUp className="h-3 w-3" />
                            {row.deltaRank}
                          </span>
                        )}
                        {selectedView === "OVERALL" && row.deltaRank < 0 && (
                          <span className="inline-flex items-center font-mono text-[10px] font-medium text-[#e53c97]">
                            <ArrowDown className="h-3 w-3" />
                            {Math.abs(row.deltaRank)}
                          </span>
                        )}
                        {selectedView === "OVERALL" && row.deltaRank === 0 && (
                          <Minus className={`h-3 w-3 ${textMuted}`} />
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="h-7 w-1.5 shrink-0" style={{ backgroundColor: row.logoAccent }} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`truncate font-[660] ${dark ? "text-[#fcfbfc]" : "text-[#f4f5f8]"}`}>
                              {row.teamName}
                            </span>
                            <span
                              className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                                dark
                                  ? "border-white/12 bg-[#151821] text-[#c4cbe0]"
                                  : "border-white/12 bg-[#1c202c] text-[#b8c0d4]"
                              }`}
                            >
                              {row.teamTag}
                            </span>
                            {selectedView === "OVERALL" && qualifyTopN > 0 && row.rank <= qualifyTopN && (
                              <span className="bg-[#ff3b1f]/20 px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#f4f5f8]">
                                Q
                              </span>
                            )}
                            {selectedView === "OVERALL" && rushTargetPts > 0 && row.totalPts >= rushTargetPts && (
                              <span className="border border-[#fc6d26] px-1.5 py-0.5 font-mono text-[9px] text-[#ff6a00]">
                                RUSH
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className={`px-3 py-3.5 text-center font-mono text-[12px] tabular-nums ${textMuted}`}>
                      {selectedView === "OVERALL"
                        ? row.matchesPlayed
                        : row.lastMatchPlacement < 99
                        ? `#${row.lastMatchPlacement}`
                        : "-"}
                    </td>

                    <td className="px-3 py-3.5 text-center tabular-nums">
                      {row.booyahs > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ff3b1f]/20 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#f4f5f8]">
                          <Trophy className="h-3 w-3 text-[#ff6a00]" />
                          {row.booyahs}
                        </span>
                      ) : (
                        <span className={`font-mono text-[12px] ${textMuted}`}>-</span>
                      )}
                    </td>

                    <td className={`px-3 py-3.5 text-center font-mono text-[12px] tabular-nums ${textMuted}`}>
                      {row.placementPts}
                    </td>

                    <td className="px-3 py-3.5 text-center font-mono text-[13px] font-medium tabular-nums">
                      {row.killPts}
                    </td>

                    <td className="px-4 py-3.5 text-right tabular-nums">
                      <div className="flex flex-col items-end gap-1">
                        <span className={`font-mono text-[20px] font-medium leading-none ${isTop1 ? "brand-gradient-text" : dark ? "text-[#fcfbfc]" : "text-[#f4f5f8]"}`}>
                          {row.totalPts}
                        </span>
                        <div className={`h-[3px] w-24 ${dark ? "bg-[#45424d]" : "bg-[#242938]"}`}>
                          <div
                            className="h-full transition-all duration-500"
                            style={{
                              width: `${share}%`,
                              backgroundImage: isTop1
                                ? "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)"
                                : "none",
                              backgroundColor: isTop1 ? undefined : dark ? "#fcfbfc" : "#18171d",
                            }}
                          />
                        </div>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}

              {displayedRows.length === 0 && (
                <tr>
                  <td colSpan={7} className={`px-5 py-12 text-center text-[14px] ${textMuted}`}>
                    Waiting for squads and match results.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={`flex flex-wrap items-center justify-between gap-2 border-t px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] ${subBar}`}>
          <span>Tiebreak: Total Pts → Booyahs → Kills → Last Place</span>
          <span>1st = 12 Pts · 1 Kill = 1 Pt</span>
        </div>
      </div>

      {showFeed && !compact && feed.length > 0 && (
        <div className={`border ${cardBorder}`}>
          <div className={`border-b px-4 py-2.5 font-mono text-[11px] uppercase ${subBar}`}>
            [ MATCH FEED ]
          </div>
          <ul className={`max-h-60 divide-y overflow-y-auto ${rowDivide}`}>
            {feed.slice(0, 10).map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 px-4 py-3 text-[13px]">
                <div>
                  <span
                    className={`mr-2 inline-block px-2 py-0.5 font-mono text-[10px] uppercase ${
                      item.type === "BOOYAH"
                        ? "bg-[#ff3b1f]/20 text-[#ff8a65]"
                        : dark
                        ? "bg-[#242938] text-[#fcfbfc]"
                        : "bg-[#1c202c] text-[#f4f5f8]"
                    }`}
                  >
                    {item.type.replace("_", " ")}
                  </span>
                  <span className="font-[600]">{item.headline}</span>
                  {item.detail && <p className={`mt-0.5 ${textMuted}`}>{item.detail}</p>}
                </div>
                <span className={`shrink-0 font-mono text-[11px] ${textMuted}`}>
                  {new Date(item.timestamp).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
