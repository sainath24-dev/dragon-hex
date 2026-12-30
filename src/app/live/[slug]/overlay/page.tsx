"use client";

import { use, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  Calendar,
  Clock,
  Crosshair,
  Flame,
  MapPin,
  Radio,
  ShieldCheck,
  Swords,
  Target,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { BroadcastFxLayer, type BroadcastFxLevel } from "@/components/broadcast-fx-layer";
import {
  resolveBroadcastScene,
  resolveBroadcastTheme,
  type BroadcastSceneKey,
  type BroadcastThemeSpec,
} from "@/lib/broadcast-config";
import type { LiveMatchSummary, LiveTournamentPayload } from "@/lib/realtime";

/**
 * Championship-grade FFWS-style transparent OBS / vMix Browser-Source Overlay (1920x1080).
 * Uses chamfered broadcast plates, Barlow Condensed esports typography, split #1 hero podium,
 * skewed rank chevrons, metallic sheen sweeps, and theme-reactive 60fps Canvas FX.
 */
export default function ObsOverlayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [data, setData] = useState<LiveTournamentPayload | null>(null);
  const [scene, setScene] = useState<BroadcastSceneKey>("standings");
  const [themeSpec, setThemeSpec] = useState<BroadcastThemeSpec>(() => resolveBroadcastTheme("ffws_fire"));
  const [fxLevel, setFxLevel] = useState<BroadcastFxLevel>("high");
  const [useStageBg, setUseStageBg] = useState(true);
  const [rushTarget, setRushTarget] = useState(80);
  const [prizeOverride, setPrizeOverride] = useState<number | null>(null);
  const [casterNames, setCasterNames] = useState<[string, string]>(["Caster 01", "Analyst 02"]);
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    setScene(resolveBroadcastScene(qs.get("scene")));
    setThemeSpec(resolveBroadcastTheme(qs.get("theme") || "ffws_fire"));

    const rawFx = qs.get("fx");
    if (rawFx === "off" || rawFx === "low" || rawFx === "high") setFxLevel(rawFx);
    if (qs.get("bg") === "0") setUseStageBg(false);

    const targetParam = Number(qs.get("target"));
    if (Number.isFinite(targetParam) && targetParam >= 10 && targetParam <= 500) {
      setRushTarget(Math.round(targetParam));
    }

    const rawPrize = qs.get("prize");
    if (rawPrize !== null && rawPrize.trim() !== "") {
      const pVal = Number(rawPrize);
      if (Number.isFinite(pVal) && pVal >= 0) setPrizeOverride(Math.round(pVal));
    }

    const minsParam = Number(qs.get("mins"));
    if (Number.isFinite(minsParam) && minsParam >= 1 && minsParam <= 120) {
      setSecondsLeft(Math.round(minsParam * 60));
    }

    const castersParam = qs.get("casters");
    if (castersParam) {
      const parts = castersParam.split(",").map((s) => s.trim()).filter(Boolean);
      setCasterNames([parts[0] || "Caster 01", parts[1] || "Analyst 02"]);
    }

    document.body.classList.add("obs-overlay-mode");
    const es = new EventSource(`/api/tournaments/${encodeURIComponent(slug)}/stream`);
    es.onmessage = (event) => {
      try {
        setData(JSON.parse(event.data) as LiveTournamentPayload);
      } catch {
        // Ignore malformed frame
      }
    };
    return () => {
      es.close();
      document.body.classList.remove("obs-overlay-mode");
    };
  }, [slug]);

  useEffect(() => {
    if (scene !== "starting" && scene !== "break") return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [scene]);

  if (!data) return null;

  const t = themeSpec;
  const eventTitle = (data.title || slug.replace(/-/g, " ")).toUpperCase();
  const standings = data.standings;
  const topRow = standings[0];
  const latestNotice = data.feed[0]?.headline || "";
  const activeMap = (
    data.matchesSummary?.find((m) => m.matchNumber === data.activeMatchNumber)?.map ||
    data.maps?.[Math.max(0, data.activeMatchNumber - 1) % Math.max(1, data.maps.length)] ||
    "Bermuda"
  ).toUpperCase();

  const mapsList: LiveMatchSummary[] =
    data.matchesSummary && data.matchesSummary.length > 0
      ? data.matchesSummary
      : (data.maps || ["Bermuda", "Purgatory", "Kalahari"]).map((m, i) => ({
          matchNumber: i + 1,
          map: m,
          status:
            i + 1 < data.activeMatchNumber
              ? "COMPLETED"
              : i + 1 === data.activeMatchNumber
              ? "LIVE"
              : "SCHEDULED",
        }));

  const resolvedPrizePool =
    prizeOverride !== null
      ? prizeOverride
      : typeof data.prizePoolInr === "number" && data.prizePoolInr > 0
      ? data.prizePoolInr
      : 50000;
  const formatInr = (val: number) => `₹${Math.round(val).toLocaleString("en-IN")}`;
  const getFreeFireMapImage = (mapName: string) => {
    const k = mapName.toLowerCase();
    if (k.includes("purgatory")) return "/images/maps/purgatory.jpg";
    if (k.includes("kalahari")) return "/images/maps/kalahari.jpg";
    if (k.includes("alpine")) return "/images/maps/alpine.jpg";
    if (k.includes("nexterra") || k.includes("nextera")) return "/images/maps/nexterra.jpg";
    if (k.includes("bermuda")) return "/images/maps/bermuda.jpg";
    return "/images/games/freefire-max.jpg";
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const killLeaders = [...standings].sort((a, b) => b.killPts - a.killPts || b.totalPts - a.totalPts);
  const maxKills = Math.max(1, killLeaders[0]?.killPts || 1);
  const maxPts = Math.max(1, topRow?.totalPts || 1);

  const fxCardCls =
    fxLevel === "high" ? "gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : "";

  const plateBorder = (accent = false) => ({
    backgroundImage: accent ? t.headerRule : `linear-gradient(135deg, ${t.accentHex}aa, ${t.panelStyle.borderColor} 45%, ${t.accentSecondaryHex}88)`,
    padding: accent ? "2px" : "1.5px",
  });

  const plateInner = {
    backgroundColor: t.panelStyle.backgroundColor,
    color: t.panelStyle.color,
  };

  /* Shared Championship Masthead Bar */
  const renderMasthead = (badgeLabel: string, rightTag?: string) => (
    <div
      className="relative flex items-center justify-between overflow-hidden px-7 py-3.5"
      style={{ backgroundImage: t.headerBg, color: t.headerText }}
    >
      {/* Diagonal decorative broadcast stripes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-[38%] opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-55deg, #fff 0px, #fff 6px, transparent 6px, transparent 18px)",
        }}
      />
      <div className="relative z-10 flex items-center gap-4">
        <div
          className="flex h-11 w-11 items-center justify-center border"
          style={{ borderColor: "rgba(255,255,255,0.35)", backgroundColor: "rgba(0,0,0,0.32)" }}
        >
          <BrandLogo className="h-8 w-8" inverted />
        </div>
        <div>
          <div className="flex items-center gap-2.5">
            <span
              className="bc-slant-pill inline-flex items-center gap-1.5 px-3 py-0.5 bc-display text-[13px] font-bold tracking-[0.14em]"
              style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-live-dot" />
              {badgeLabel}
            </span>
            <span className="bc-hud text-[13px] font-bold uppercase tracking-[0.16em] opacity-90">
              {data.tier || "CHAMPIONSHIP"} · {data.format || "SQUAD"}
            </span>
          </div>
          <h1 className="bc-display mt-0.5 text-[36px] font-black leading-[0.95] tracking-[0.02em] drop-shadow">
            {eventTitle}
          </h1>
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-4">
        <div className="text-right">
          <p className="bc-hud text-[11px] font-bold uppercase tracking-[0.2em] opacity-80">
            {rightTag || `MATCH ${String(data.activeMatchNumber).padStart(2, "0")}`}
          </p>
          <p className="bc-display text-[32px] font-black leading-none tracking-[0.04em]">
            {activeMap}
          </p>
        </div>
      </div>
    </div>
  );

  /* Shared Footer Broadcast Ticker */
  const renderFooterBar = (leftText: string, rightText = "DRAGONHEX ESPORTS") => (
    <div
      className="flex items-center justify-between px-6 py-2 bc-hud text-[12px] font-bold uppercase tracking-[0.16em]"
      style={{
        backgroundColor: t.subStyle.backgroundColor,
        color: t.mutedColor,
        borderTop: `1px solid ${t.dividerColor}`,
      }}
    >
      <span className="truncate">{leftText}</span>
      <span style={{ color: t.accentHex }}>{rightText}</span>
    </div>
  );

  const isHudScene =
    scene === "topbar" || scene === "rail" || scene === "lowerthird" || scene === "caster";
  const showStageArt = useStageBg && !isHudScene;

  return (
    <div className="gfx-3d-stage pointer-events-none fixed inset-0 overflow-hidden bg-transparent p-5 sm:p-7">
      {/* Unique painted cinematic stage artwork per theme (slow breathing zoom) */}
      {showStageArt && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <motion.img
            key={t.bgImage}
            src={t.bgImage}
            alt=""
            initial={{ scale: 1.04, opacity: 0 }}
            animate={{ scale: [1.02, 1.08, 1.02], opacity: 1 }}
            transition={{
              scale: { duration: 22, repeat: Infinity, ease: "easeInOut" },
              opacity: { duration: 0.6 },
            }}
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: t.isLight
                ? "radial-gradient(ellipse at center, rgba(252,251,252,0.18) 0%, rgba(252,251,252,0.62) 100%)"
                : "radial-gradient(ellipse at center, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.72) 100%)",
            }}
          />
        </div>
      )}
      <BroadcastFxLayer themeKey={t.key} level={fxLevel} />

      <div className="relative z-10 h-full w-full">
        {/* ============================================================
            1. OVERALL STANDINGS — ICONIC SPLIT FFWS LAN LAYOUT
            Left #1 Champion Hero Card  |  Right #2–#12 Angled Ladder
            ============================================================ */}
        {scene === "standings" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="bc-chamfer w-full max-w-[1220px] shadow-2xl"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.7), 0 0 55px ${t.accentHex}33`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead(data.isLive ? "ON AIR · LIVE" : "OVERALL STANDINGS")}

                {/* Giant subtle watermark behind board */}
                <div
                  aria-hidden="true"
                  className="bc-display pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 select-none text-[160px] font-black leading-none opacity-[0.04]"
                  style={{ color: t.accentHex }}
                >
                  STANDINGS
                </div>

                <div className="relative z-10 grid gap-4 p-4 lg:grid-cols-12">
                  {/* LEFT HERO SPOTLIGHT — #1 LEADER */}
                  <div className="lg:col-span-4">
                    {topRow ? (
                      <motion.div
                        initial={{ x: -24, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.12 }}
                        className="bc-chamfer-sm flex h-full flex-col justify-between overflow-hidden"
                        style={{
                          backgroundImage: `linear-gradient(165deg, ${t.highlightBg} 0%, ${t.subStyle.backgroundColor} 65%)`,
                          border: `1.5px solid ${t.accentHex}aa`,
                        }}
                      >
                        <div className="p-5">
                          <div className="flex items-center justify-between">
                            <span
                              className="bc-slant-pill inline-flex items-center gap-1.5 px-3 py-1 bc-display text-[14px] font-black tracking-[0.14em]"
                              style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                            >
                              <Trophy className="h-3.5 w-3.5" /> RANK #01 LEADER
                            </span>
                            <span
                              className="h-4 w-4"
                              style={{ backgroundColor: topRow.logoAccent }}
                            />
                          </div>

                          <div className="mt-5 flex items-baseline gap-2">
                            <span
                              className="bc-display text-[78px] font-black leading-[0.82]"
                              style={{ color: t.accentHex }}
                            >
                              01
                            </span>
                            <div className="min-w-0">
                              <p className="bc-hud text-[12px] font-bold uppercase tracking-[0.2em]" style={{ color: t.mutedColor }}>
                                [{topRow.teamTag}]
                              </p>
                              <h2 className="bc-display truncate text-[34px] font-black leading-[0.95]">
                                {topRow.teamName}
                              </h2>
                            </div>
                          </div>

                          {/* Giant Total Points */}
                          <div
                            className="bc-chamfer-sm mt-6 flex items-end justify-between px-5 py-4"
                            style={{
                              backgroundImage: t.headerBg,
                              color: t.headerText,
                            }}
                          >
                            <div>
                              <p className="bc-hud text-[11px] font-bold uppercase tracking-[0.2em] opacity-85">
                                Total Points
                              </p>
                              <p className="bc-display text-[56px] font-black leading-[0.85]">
                                {topRow.totalPts}
                              </p>
                            </div>
                            <div className="text-right bc-hud">
                              <p className="text-[11px] font-bold uppercase opacity-80">Last Map</p>
                              <p className="bc-display text-[28px] font-black leading-none">
                                #{topRow.lastMatchPlacement || 1}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div
                          className="grid grid-cols-3 gap-px border-t"
                          style={{
                            borderColor: t.dividerColor,
                            backgroundColor: t.dividerColor,
                          }}
                        >
                          {[
                            { label: "Booyahs", value: topRow.booyahs },
                            { label: "Place Pts", value: topRow.placementPts },
                            { label: "Elims", value: topRow.killPts },
                          ].map((stat) => (
                            <div
                              key={stat.label}
                              className="py-3 text-center"
                              style={{ backgroundColor: t.panelStyle.backgroundColor }}
                            >
                              <p className="bc-hud text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: t.mutedColor }}>
                                {stat.label}
                              </p>
                              <p className="bc-display text-[28px] font-black leading-none" style={{ color: t.accentHex }}>
                                {stat.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    ) : (
                      <div
                        className="bc-chamfer-sm flex h-full min-h-[260px] items-center justify-center p-6 bc-display text-[22px] font-bold"
                        style={{ backgroundColor: t.subStyle.backgroundColor, color: t.mutedColor }}
                      >
                        Awaiting match scores
                      </div>
                    )}
                  </div>

                  {/* RIGHT LADDER — #2 TO #12 COMPACT ANGLED ROWS */}
                  <div className="flex flex-col lg:col-span-8">
                    <div
                      className="grid grid-cols-12 items-center px-3 py-1.5 bc-hud text-[11px] font-bold uppercase tracking-[0.16em]"
                      style={{ color: t.mutedColor }}
                    >
                      <span className="col-span-2">Rank</span>
                      <span className="col-span-4">Squad</span>
                      <span className="col-span-1 text-center">W</span>
                      <span className="col-span-2 text-center">Place</span>
                      <span className="col-span-1 text-center">Elim</span>
                      <span className="col-span-2 text-right pr-2">Total</span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {standings.slice(1, 12).map((row, idx) => {
                        const pct = Math.max(8, Math.round((row.totalPts / maxPts) * 100));
                        return (
                          <motion.div
                            key={row.teamId}
                            initial={{ x: 24, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: 0.04 * idx }}
                            className="bc-row-slant relative grid grid-cols-12 items-center overflow-hidden"
                            style={{
                              backgroundColor: idx < 2 ? t.highlightBg : t.subStyle.backgroundColor,
                              borderLeft: `4px solid ${row.logoAccent}`,
                            }}
                          >
                            {/* Subtle progress bar floor */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute bottom-0 left-0 h-[2px]"
                              style={{ width: `${pct}%`, backgroundColor: t.accentHex, opacity: 0.6 }}
                            />

                            <div className="col-span-2 flex items-center gap-1.5 px-3 py-2">
                              <span className="bc-display text-[22px] font-black leading-none tabular-nums">
                                {String(row.rank).padStart(2, "0")}
                              </span>
                              {row.deltaRank > 0 && (
                                <ArrowUp className="h-3.5 w-3.5" style={{ color: "#35ed7e" }} />
                              )}
                              {row.deltaRank < 0 && (
                                <ArrowDown className="h-3.5 w-3.5" style={{ color: "#ff4d6d" }} />
                              )}
                            </div>

                            <div className="col-span-4 flex items-center gap-2 overflow-hidden pr-2">
                              <span className="bc-display truncate text-[21px] font-extrabold leading-none">
                                {row.teamName}
                              </span>
                              <span className="hidden bc-hud text-[11px] font-bold sm:inline" style={{ color: t.mutedColor }}>
                                [{row.teamTag}]
                              </span>
                            </div>

                            <span className="col-span-1 text-center bc-display text-[18px] font-bold tabular-nums">
                              {row.booyahs > 0 ? (
                                <span
                                  className="inline-flex h-5 w-5 items-center justify-center rounded-sm text-[13px]"
                                  style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                                >
                                  {row.booyahs}
                                </span>
                              ) : (
                                <span style={{ color: t.mutedColor }}>-</span>
                              )}
                            </span>

                            <span className="col-span-2 text-center bc-display text-[18px] font-bold tabular-nums" style={{ color: t.mutedColor }}>
                              {row.placementPts}
                            </span>

                            <span className="col-span-1 text-center bc-display text-[18px] font-bold tabular-nums">
                              {row.killPts}
                            </span>

                            <div
                              className="col-span-2 flex h-full items-center justify-end px-4 py-2"
                              style={{
                                backgroundImage: idx < 2 ? t.headerBg : undefined,
                                backgroundColor: idx >= 2 ? "rgba(0,0,0,0.28)" : undefined,
                                color: idx < 2 ? t.headerText : t.panelStyle.color,
                              }}
                            >
                              <span className="bc-display text-[24px] font-black leading-none tabular-nums">
                                {row.totalPts}
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {renderFooterBar(
                  "TIEBREAK: TOTAL PTS → BOOYAHS → ELIMS → LAST PLACE  •  1ST = 12 PTS  •  1 ELIM = 1 PT",
                  "DRAGONHEX ESPORTS"
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            2. BOOYAH WINNER SPLASH — MASSIVE CHAMPIONSHIP BANNER
            ============================================================ */}
        {scene === "booyah" && (data.booyahBanner || topRow) && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 24 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="bc-chamfer w-full max-w-[1040px] shadow-2xl"
              style={{
                ...plateBorder(true),
                boxShadow: `0 30px 95px rgba(0,0,0,0.75), 0 0 70px ${t.accentHex}55`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                <div
                  aria-hidden="true"
                  className="bc-display pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 select-none text-[210px] font-black leading-none opacity-[0.06]"
                  style={{ color: t.accentHex }}
                >
                  BOOYAH
                </div>

                <div
                  className="flex items-center justify-between px-9 py-4"
                  style={{ backgroundImage: t.headerBg, color: t.headerText }}
                >
                  <div className="flex items-center gap-3 bc-display text-[26px] font-black tracking-[0.12em]">
                    <Trophy className="h-6 w-6" />
                    {data.booyahBanner
                      ? `MATCH ${String(data.booyahBanner.matchNumber).padStart(2, "0")} · BOOYAH!`
                      : "TOURNAMENT LEADER"}
                  </div>
                  <span className="bc-hud text-[13px] font-bold uppercase tracking-[0.2em]">
                    {eventTitle}
                  </span>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-8 px-10 py-11">
                  <div>
                    <span
                      className="bc-slant-pill inline-block px-3.5 py-0.5 bc-hud text-[12px] font-bold uppercase tracking-[0.2em]"
                      style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                    >
                      CHAMPION SQUAD
                    </span>
                    <h1 className="bc-display mt-3 text-[76px] font-black leading-[0.88] tracking-[0.01em] drop-shadow">
                      {data.booyahBanner ? data.booyahBanner.teamName : topRow.teamName}
                    </h1>
                    <p className="bc-hud mt-2 text-[18px] font-bold uppercase tracking-[0.2em]" style={{ color: t.accentHex }}>
                      [{data.booyahBanner ? data.booyahBanner.teamTag : topRow.teamTag}]
                    </p>
                  </div>

                  <div
                    className="bc-chamfer-sm min-w-[210px] px-8 py-5 text-center"
                    style={{
                      backgroundImage: t.headerBg,
                      color: t.headerText,
                    }}
                  >
                    <p className="bc-hud text-[12px] font-bold uppercase tracking-[0.2em] opacity-85">
                      {data.booyahBanner ? "Match Elims" : "Total Points"}
                    </p>
                    <p className="bc-display text-[76px] font-black leading-[0.85]">
                      {data.booyahBanner ? data.booyahBanner.kills : topRow.totalPts}
                    </p>
                  </div>
                </div>
                {renderFooterBar(`WINNER · ${activeMap}`, "DRAGONHEX BROADCAST")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            3. TOP FRAGGERS / MVP — HERO + SLANTED BARS
            ============================================================ */}
        {scene === "mvp" && killLeaders[0] && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bc-chamfer w-full max-w-[1160px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.72), 0 0 50px ${t.accentHex}33`,
              }}
            >
              <div className={`bc-chamfer bc-carbon overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("TOP FRAGGERS", "ELIMINATION LEADERS")}
                <div className="grid gap-5 p-6 lg:grid-cols-12">
                  <div
                    className="bc-chamfer-sm flex flex-col justify-between p-7 lg:col-span-5"
                    style={{ backgroundImage: t.headerBg, color: t.headerText }}
                  >
                    <div>
                      <span className="bc-slant-pill inline-flex items-center gap-1.5 bg-black/35 px-3 py-1 bc-hud text-[12px] font-bold uppercase tracking-[0.2em]">
                        <Flame className="h-3.5 w-3.5" /> #1 KILL LEADER
                      </span>
                      <h2 className="bc-display mt-4 text-[52px] font-black leading-[0.9]">
                        {killLeaders[0].teamName}
                      </h2>
                      <p className="bc-hud mt-1 text-[14px] font-bold uppercase opacity-85">
                        [{killLeaders[0].teamTag}] · RANK #{killLeaders[0].rank}
                      </p>
                    </div>
                    <div className="mt-8 flex items-end justify-between border-t border-white/25 pt-4">
                      <div>
                        <p className="bc-hud text-[11px] font-bold uppercase opacity-80">Total Elims</p>
                        <p className="bc-display text-[78px] font-black leading-[0.82]">
                          {killLeaders[0].killPts}
                        </p>
                      </div>
                      <Crosshair className="h-12 w-12 opacity-60" />
                    </div>
                  </div>

                  <div className="flex flex-col justify-center gap-3 lg:col-span-7">
                    {killLeaders.slice(0, 4).map((row, idx) => {
                      const pct = Math.max(12, Math.round((row.killPts / maxKills) * 100));
                      return (
                        <div
                          key={row.teamId}
                          className="bc-row-slant relative overflow-hidden px-5 py-4"
                          style={{
                            backgroundColor: idx === 0 ? t.highlightBg : t.subStyle.backgroundColor,
                            borderLeft: `5px solid ${idx === 0 ? t.accentHex : row.logoAccent}`,
                          }}
                        >
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-0 left-0 h-[3px]"
                            style={{ width: `${pct}%`, backgroundImage: t.headerRule }}
                          />
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <span
                                className="bc-display text-[36px] font-black leading-none"
                                style={{ color: idx === 0 ? t.accentHex : t.mutedColor }}
                              >
                                0{idx + 1}
                              </span>
                              <div>
                                <p className="bc-display text-[28px] font-black leading-none">
                                  {row.teamName}
                                </p>
                                <p className="bc-hud mt-0.5 text-[12px] font-bold uppercase" style={{ color: t.mutedColor }}>
                                  [{row.teamTag}] · {row.booyahs} Booyah · {row.totalPts} PTS
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 bc-display text-[40px] font-black leading-none">
                              <Crosshair className="h-5 w-5" style={{ color: t.accentHex }} />
                              {row.killPts}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {renderFooterBar("MOST ELIMINATIONS ACROSS ALL MATCHES")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            4. RIGHT SIDE-RAIL LIVE TICKER (SLEEK GAMEPLAY HUD)
            ============================================================ */}
        {scene === "rail" && (
          <motion.div
            initial={{ x: 80, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="bc-chamfer-sm ml-auto w-[345px] shadow-2xl"
            style={plateBorder(true)}
          >
            <div className="bc-chamfer-sm overflow-hidden" style={plateInner}>
              <div
                className="flex items-center justify-between px-4 py-2.5"
                style={{ backgroundImage: t.headerBg, color: t.headerText }}
              >
                <span className="flex items-center gap-2 bc-display text-[20px] font-black tracking-[0.08em]">
                  <span className="h-2 w-2 rounded-full bg-white animate-live-dot" />
                  LIVE STANDINGS
                </span>
                <span className="bc-hud text-[12px] font-bold uppercase">
                  M{String(data.activeMatchNumber).padStart(2, "0")}
                </span>
              </div>

              <div className="grid grid-cols-12 px-3 py-1.5 bc-hud text-[10px] font-bold uppercase tracking-[0.14em]" style={t.subStyle}>
                <span className="col-span-2">#</span>
                <span className="col-span-5">Team</span>
                <span className="col-span-2 text-center">Elim</span>
                <span className="col-span-3 text-right">Pts</span>
              </div>

              <div className="divide-y" style={{ borderColor: t.dividerColor }}>
                {standings.slice(0, 12).map((row) => (
                  <div
                    key={row.teamId}
                    className="grid grid-cols-12 items-center px-3 py-1.5"
                    style={{
                      backgroundColor: row.rank === 1 ? t.highlightBg : "transparent",
                      borderLeft: `3px solid ${row.logoAccent}`,
                    }}
                  >
                    <span
                      className="col-span-2 bc-display text-[20px] font-black leading-none"
                      style={{ color: row.rank === 1 ? t.accentHex : t.panelStyle.color }}
                    >
                      {String(row.rank).padStart(2, "0")}
                    </span>
                    <span className="col-span-5 truncate bc-display text-[19px] font-extrabold leading-none">
                      {row.teamTag}
                    </span>
                    <span className="col-span-2 text-center bc-display text-[17px] font-bold" style={{ color: t.mutedColor }}>
                      {row.killPts}
                    </span>
                    <span
                      className="col-span-3 text-right bc-display text-[22px] font-black leading-none"
                      style={{ color: row.rank === 1 ? t.accentHex : t.panelStyle.color }}
                    >
                      {row.totalPts}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ============================================================
            5. STARTING SOON & 6. INTERMISSION / BRB
            ============================================================ */}
        {(scene === "starting" || scene === "break") && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bc-chamfer w-full max-w-[1200px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.75), 0 0 60px ${t.accentHex}38`,
              }}
            >
              <div className={`bc-chamfer bc-carbon overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead(scene === "starting" ? "STARTING SOON" : "INTERMISSION · BRB")}
                <div className="grid gap-8 px-10 py-11 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-7">
                    <p className="bc-hud text-[14px] font-bold uppercase tracking-[0.22em]" style={{ color: t.accentHex }}>
                      {scene === "starting" ? "GET READY TO DROP IN" : `NEXT MAP: ${activeMap}`}
                    </p>
                    <h2 className="bc-display mt-2 text-[68px] font-black leading-[0.9] tracking-[0.01em]">
                      {eventTitle}
                    </h2>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {mapsList.slice(0, 6).map((m) => (
                        <span
                          key={m.matchNumber}
                          className="bc-slant-pill inline-flex items-center gap-2 px-3 py-1 bc-hud text-[12px] font-bold uppercase"
                          style={{
                            backgroundColor:
                              m.matchNumber === data.activeMatchNumber ? t.badgeBg : t.subStyle.backgroundColor,
                            color: m.matchNumber === data.activeMatchNumber ? t.badgeText : t.panelStyle.color,
                          }}
                        >
                          <img
                            src={getFreeFireMapImage(m.map)}
                            alt={m.map}
                            className="h-5 w-5 rounded-[2px] object-cover"
                          />
                          M{String(m.matchNumber).padStart(2, "0")} · {m.map}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div
                    className="bc-chamfer-sm relative overflow-hidden p-8 text-center lg:col-span-5"
                    style={{ backgroundImage: t.headerBg, color: t.headerText }}
                  >
                    <img
                      src={getFreeFireMapImage(activeMap)}
                      alt={activeMap}
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
                    />
                    <div className="relative z-10">
                      <p className="inline-flex items-center gap-2 bc-hud text-[12px] font-bold uppercase tracking-[0.24em] opacity-90">
                        <Clock className="h-4 w-4" />
                        {scene === "starting" ? "LIVE IN" : "BACK IN"}
                      </p>
                      <p className="bc-display mt-2 text-[94px] font-black leading-[0.82] tabular-nums drop-shadow">
                        {mm}:{ss}
                      </p>
                      <p className="bc-hud mt-3 text-[12px] font-bold uppercase tracking-[0.18em] opacity-90">
                        {standings.length} SQUADS • {activeMap}
                      </p>
                    </div>
                  </div>
                </div>
                {scene === "break" && standings.length > 0 && (
                  <div className="grid grid-cols-3 gap-px border-t" style={{ backgroundColor: t.dividerColor, borderColor: t.dividerColor }}>
                    {standings.slice(0, 3).map((row) => (
                      <div key={row.teamId} className="flex items-center justify-between px-6 py-3" style={t.subStyle}>
                        <span className="bc-display text-[22px] font-black">
                          #{row.rank} {row.teamName}
                        </span>
                        <span className="bc-display text-[26px] font-black" style={{ color: t.accentHex }}>
                          {row.totalPts}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {renderFooterBar("OFFICIAL STREAM • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            7. CHAMPION RUSH — MATCH POINT BOARD
            ============================================================ */}
        {scene === "champion_rush" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={plateBorder(true)}
            >
              <div className={`bc-chamfer bc-carbon overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("CHAMPION RUSH", `TARGET ${rushTarget} PTS`)}
                <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
                  {standings.slice(0, 12).map((row) => {
                    const hit = row.totalPts >= rushTarget;
                    const pct = Math.min(100, Math.round((row.totalPts / Math.max(1, rushTarget)) * 100));
                    return (
                      <div
                        key={row.teamId}
                        className="bc-chamfer-sm p-4"
                        style={{
                          backgroundColor: hit ? t.highlightBg : t.subStyle.backgroundColor,
                          border: `1.5px solid ${hit ? t.cutlineBorder : t.dividerColor}`,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="bc-hud text-[12px] font-bold uppercase" style={{ color: t.mutedColor }}>
                            #{String(row.rank).padStart(2, "0")} · [{row.teamTag}]
                          </span>
                          {hit ? (
                            <span
                              className="bc-slant-pill inline-flex items-center gap-1 px-2.5 py-0.5 bc-display text-[13px] font-black"
                              style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                            >
                              <Zap className="h-3 w-3" /> MATCH POINT
                            </span>
                          ) : (
                            <span className="bc-hud text-[11px] font-bold uppercase" style={{ color: t.mutedColor }}>
                              -{Math.max(0, rushTarget - row.totalPts)} PTS
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex items-end justify-between gap-2">
                          <p className="bc-display truncate text-[26px] font-black leading-none">
                            {row.teamName}
                          </p>
                          <p className="bc-display text-[36px] font-black leading-none" style={{ color: hit ? t.accentHex : t.panelStyle.color }}>
                            {row.totalPts}
                          </p>
                        </div>
                        <div className="mt-3 h-2 w-full" style={{ backgroundColor: t.dividerColor }}>
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundImage: hit ? t.headerRule : undefined,
                              backgroundColor: hit ? undefined : t.accentHex,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {renderFooterBar(`REACH ${rushTarget} PTS + WIN A BOOYAH TO CLAIM CHAMPION`)}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            8. HEAD-TO-HEAD / 9. MAP LINEUP / 10. TOPBAR / 11. LOWERTHIRD / 12. CASTER
            ============================================================ */}
        {scene === "matchup" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-[1160px] space-y-4"
            >
              <div className="bc-chamfer-sm" style={plateBorder(true)}>
                <div className="bc-chamfer-sm flex items-center justify-between px-7 py-3" style={{ backgroundImage: t.headerBg, color: t.headerText }}>
                  <span className="flex items-center gap-2 bc-display text-[26px] font-black tracking-[0.1em]">
                    <Swords className="h-5 w-5" /> HEAD-TO-HEAD · TITLE RACE
                  </span>
                  <span className="bc-hud text-[13px] font-bold uppercase">{eventTitle}</span>
                </div>
              </div>
              {standings.length >= 2 && (
                <div className="grid gap-6 md:grid-cols-2">
                  {standings.slice(0, 2).map((row, idx) => (
                    <div key={row.teamId} className="bc-chamfer" style={plateBorder(idx === 0)}>
                      <div className={`bc-chamfer bc-carbon p-8 text-center ${fxCardCls}`} style={plateInner}>
                        <span
                          className="bc-slant-pill inline-block px-4 py-1 bc-hud text-[12px] font-bold uppercase"
                          style={{ backgroundColor: idx === 0 ? t.badgeBg : t.subStyle.backgroundColor, color: idx === 0 ? t.badgeText : t.panelStyle.color }}
                        >
                          RANK 0{row.rank} · {idx === 0 ? "LEADER" : "CHALLENGER"}
                        </span>
                        <h2 className="bc-display mt-3 text-[52px] font-black leading-[0.9]">{row.teamName}</h2>
                        <p className="bc-hud text-[14px] font-bold uppercase" style={{ color: t.accentHex }}>
                          [{row.teamTag}]
                        </p>
                        <p className="bc-display mt-4 text-[90px] font-black leading-[0.82]" style={{ color: idx === 0 ? t.accentHex : t.panelStyle.color }}>
                          {row.totalPts}
                        </p>
                        <div className="mt-6 grid grid-cols-3 gap-2">
                          {[
                            { l: "Booyahs", v: row.booyahs },
                            { l: "Place", v: row.placementPts },
                            { l: "Elims", v: row.killPts },
                          ].map((s) => (
                            <div key={s.l} className="bc-chamfer-sm py-3" style={t.subStyle}>
                              <p className="bc-hud text-[10px] font-bold uppercase">{s.l}</p>
                              <p className="bc-display text-[30px] font-black leading-none" style={{ color: t.panelStyle.color }}>
                                {s.v}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}

        {scene === "map_rotation" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bc-chamfer w-full max-w-[1220px]"
              style={plateBorder(true)}
            >
              <div className={`bc-chamfer bc-carbon overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("MAP ROTATION", `${mapsList.length} MATCHES`)}
                <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
                  {mapsList.map((m) => {
                    const done = m.status === "COMPLETED";
                    const live = m.matchNumber === data.activeMatchNumber && !done;
                    return (
                      <div
                        key={m.matchNumber}
                        className="bc-chamfer-sm relative overflow-hidden"
                        style={{
                          backgroundColor: live ? t.highlightBg : t.subStyle.backgroundColor,
                          border: `1.5px solid ${live ? t.accentHex : t.dividerColor}`,
                          boxShadow: live ? `0 0 28px ${t.accentHex}38` : "none",
                        }}
                      >
                        <div className="relative h-40 w-full overflow-hidden border-b" style={{ borderColor: t.dividerColor }}>
                          <img
                            src={getFreeFireMapImage(m.map)}
                            alt={`Free Fire map ${m.map}`}
                            className="h-full w-full object-cover"
                          />
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                "linear-gradient(to top, rgba(8,8,12,0.92) 0%, rgba(8,8,12,0.22) 55%, rgba(8,8,12,0.45) 100%)",
                            }}
                          />
                          <div className="absolute inset-x-4 top-3 flex items-center justify-between">
                            <span className="inline-flex items-center gap-1 bc-hud text-[11px] font-bold uppercase text-white drop-shadow">
                              <MapPin className="h-3.5 w-3.5" style={{ color: t.accentHex }} />
                              MATCH {String(m.matchNumber).padStart(2, "0")}
                            </span>
                            <span
                              className="bc-slant-pill px-2.5 py-0.5 bc-display text-[12px] font-bold"
                              style={
                                done
                                  ? { backgroundColor: t.badgeBg, color: t.badgeText }
                                  : live
                                  ? { backgroundColor: t.accentHex, color: "#0b0a0e" }
                                  : { backgroundColor: "rgba(0,0,0,0.65)", color: "#e5e7eb" }
                              }
                            >
                              {done ? "DONE" : live ? "NEXT" : "SOON"}
                            </span>
                          </div>
                          <h3 className="bc-display absolute bottom-2.5 left-4 text-[38px] font-black uppercase leading-none text-white drop-shadow">
                            {m.map}
                          </h3>
                        </div>
                        <div className="px-4 py-3">
                          <p className="bc-hud text-[12px] font-bold uppercase" style={{ color: done && m.winnerName ? t.accentHex : t.mutedColor }}>
                            {m.winnerName ? `Booyah: ${m.winnerName} · ${m.winnerKills ?? 0}K` : "Official Free Fire Map • Pending Result"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {scene === "topbar" && (
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bc-chamfer-sm mx-auto w-full max-w-[920px] shadow-2xl"
            style={plateBorder(true)}
          >
            <div className="bc-chamfer-sm grid grid-cols-12 items-center" style={plateInner}>
              <div className="col-span-5 flex items-center gap-3 px-5 py-2.5" style={{ backgroundImage: t.headerBg, color: t.headerText }}>
                <BrandLogo className="h-7 w-7" inverted />
                <div className="min-w-0">
                  <p className="bc-hud text-[10px] font-bold uppercase tracking-[0.2em] opacity-90">
                    {data.isLive ? "LIVE" : "MATCH"} · {activeMap}
                  </p>
                  <p className="bc-display truncate text-[22px] font-black leading-none">{eventTitle}</p>
                </div>
              </div>
              <div className="col-span-2 text-center">
                <p className="bc-hud text-[9px] font-bold uppercase" style={{ color: t.mutedColor }}>Match</p>
                <p className="bc-display text-[26px] font-black leading-none">{String(data.activeMatchNumber).padStart(2, "0")}</p>
              </div>
              <div className="col-span-3 text-center">
                <p className="bc-hud text-[9px] font-bold uppercase" style={{ color: t.mutedColor }}>Leader</p>
                <p className="bc-display truncate text-[22px] font-black leading-none" style={{ color: t.accentHex }}>
                  {topRow ? `${topRow.teamTag} · ${topRow.totalPts}` : "—"}
                </p>
              </div>
              <div className="col-span-2 text-center">
                <p className="bc-hud text-[9px] font-bold uppercase" style={{ color: t.mutedColor }}>Teams</p>
                <p className="bc-display text-[24px] font-black leading-none">{standings.length}</p>
              </div>
            </div>
          </motion.div>
        )}

        {scene === "lowerthird" && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="fixed bottom-8 left-8 right-8"
          >
            <div className="bc-chamfer-sm shadow-2xl" style={plateBorder(true)}>
              <div className="bc-chamfer-sm grid items-stretch md:grid-cols-12" style={plateInner}>
                <div className="flex items-center gap-3 px-6 py-3.5 md:col-span-4" style={{ backgroundImage: t.headerBg, color: t.headerText }}>
                  <BrandLogo className="h-9 w-9" inverted />
                  <div className="min-w-0">
                    <p className="bc-hud inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em]">
                      <Radio className="h-3 w-3 animate-live-dot" /> M{String(data.activeMatchNumber).padStart(2, "0")} · {activeMap}
                    </p>
                    <p className="bc-display truncate text-[26px] font-black leading-none">{eventTitle}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 md:col-span-8">
                  {standings.slice(0, 3).map((row, idx) => (
                    <div
                      key={row.teamId}
                      className="flex items-center justify-between px-5 py-3"
                      style={idx > 0 ? { borderLeft: `1px solid ${t.dividerColor}` } : undefined}
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <span className="bc-display text-[26px] font-black" style={{ color: t.accentHex }}>
                          #{row.rank}
                        </span>
                        <span className="bc-display truncate text-[24px] font-black">{row.teamTag}</span>
                      </div>
                      <span className="bc-display text-[32px] font-black leading-none">{row.totalPts}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {scene === "caster" && (
          <div className="flex h-full w-full flex-col justify-between gap-5">
            <div className="bc-chamfer-sm" style={plateBorder(true)}>
              <div className="bc-chamfer-sm flex items-center justify-between px-6 py-2.5" style={{ backgroundImage: t.headerBg, color: t.headerText }}>
                <div className="flex items-center gap-3">
                  <BrandLogo className="h-7 w-7" inverted />
                  <span className="bc-display text-[24px] font-black">{eventTitle}</span>
                </div>
                <span className="bc-hud text-[12px] font-bold uppercase tracking-[0.2em]">
                  CASTER DESK · M{String(data.activeMatchNumber).padStart(2, "0")}
                </span>
              </div>
            </div>
            <div className="grid flex-1 items-center gap-6 md:grid-cols-2">
              {casterNames.map((name, i) => (
                <div key={i} className="flex flex-col">
                  <div
                    className="relative aspect-video w-full border-2 bg-transparent"
                    style={{ borderColor: i === 0 ? t.accentHex : t.accentSecondaryHex }}
                  >
                    <span
                      className="bc-slant-pill absolute left-2 top-2 px-3 py-0.5 bc-hud text-[11px] font-bold uppercase"
                      style={{ backgroundImage: t.headerBg, color: t.headerText }}
                    >
                      CAM 0{i + 1}
                    </span>
                  </div>
                  <div className="bc-chamfer-sm -mt-1 flex items-center justify-between px-5 py-3" style={{ backgroundImage: t.headerBg, color: t.headerText }}>
                    <div>
                      <p className="bc-hud text-[10px] font-bold uppercase tracking-[0.2em] opacity-85">
                        {i === 0 ? "PLAY-BY-PLAY CASTER" : "COLOR ANALYST"}
                      </p>
                      <p className="bc-display text-[30px] font-black leading-none">{name}</p>
                    </div>
                    <BrandLogo className="h-7 w-7 opacity-80" inverted />
                  </div>
                </div>
              ))}
            </div>
            {renderFooterBar(
              latestNotice || `LEADER: ${topRow ? `${topRow.teamTag} (${topRow.totalPts} PTS)` : "TBD"}`,
              `${standings.length} SQUADS`
            )}
          </div>
        )}

        {/* ============================================================
            13. MATCH SUMMARY CARD (POST-MATCH AAA RECAP)
            ============================================================ */}
        {scene === "match_summary" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.75), 0 0 55px ${t.accentHex}38`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("MATCH SUMMARY", `MAP ${String(data.activeMatchNumber).padStart(2, "0")}`)}
                <div
                  aria-hidden="true"
                  className="bc-display pointer-events-none absolute -bottom-8 right-6 select-none text-[180px] font-black leading-none opacity-[0.04]"
                  style={{ color: t.accentHex }}
                >
                  SUMMARY
                </div>

                <div className="relative z-10 grid gap-5 p-6 lg:grid-cols-12">
                  {/* Left: Winner + Quick Match Totals */}
                  <div className="space-y-4 lg:col-span-5">
                    <div
                      className="bc-chamfer-sm p-6"
                      style={{ backgroundImage: t.headerBg, color: t.headerText }}
                    >
                      <span className="bc-slant-pill inline-flex items-center gap-1.5 bg-black/35 px-3 py-0.5 bc-hud text-[11px] font-bold uppercase tracking-[0.2em]">
                        <Trophy className="h-3.5 w-3.5" /> MATCH WINNER
                      </span>
                      <h2 className="bc-display mt-3 text-[54px] font-black leading-[0.88]">
                        {data.booyahBanner?.teamName || topRow?.teamName || "TBD"}
                      </h2>
                      <p className="bc-hud mt-1 text-[14px] font-bold uppercase opacity-90">
                        [{data.booyahBanner?.teamTag || topRow?.teamTag || "---"}] · {activeMap}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          label: "Lobby Elims",
                          value: standings.reduce((s, r) => s + r.killPts, 0),
                        },
                        { label: "Total Squads", value: standings.length },
                        { label: "Matches Done", value: mapsList.filter((m) => m.status === "COMPLETED").length || data.activeMatchNumber },
                        {
                          label: "High Score",
                          value: topRow?.totalPts ?? 0,
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="bc-chamfer-sm p-4"
                          style={{
                            backgroundColor: t.subStyle.backgroundColor,
                            border: `1px solid ${t.dividerColor}`,
                          }}
                        >
                          <p className="bc-hud text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: t.mutedColor }}>
                            {stat.label}
                          </p>
                          <p className="bc-display mt-1 text-[42px] font-black leading-none" style={{ color: t.accentHex }}>
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Top 6 Standings Snapshot */}
                  <div className="flex flex-col gap-2 lg:col-span-7">
                    <p className="bc-hud px-1 text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: t.mutedColor }}>
                      TOP 6 STANDINGS SNAPSHOT
                    </p>
                    {standings.slice(0, 6).map((row, idx) => {
                      const pct = Math.max(10, Math.round((row.totalPts / maxPts) * 100));
                      return (
                        <motion.div
                          key={row.teamId}
                          initial={{ x: 20, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: 0.05 * idx }}
                          className="bc-row-slant relative grid grid-cols-12 items-center overflow-hidden px-4 py-3"
                          style={{
                            backgroundColor: idx === 0 ? t.highlightBg : t.subStyle.backgroundColor,
                            borderLeft: `4px solid ${row.logoAccent}`,
                          }}
                        >
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-0 left-0 h-[2px]"
                            style={{ width: `${pct}%`, backgroundImage: t.headerRule }}
                          />
                          <span className="col-span-2 bc-display text-[28px] font-black leading-none" style={{ color: idx === 0 ? t.accentHex : t.panelStyle.color }}>
                            0{row.rank}
                          </span>
                          <span className="col-span-5 truncate bc-display text-[26px] font-black leading-none">
                            {row.teamName}
                          </span>
                          <span className="col-span-2 text-center bc-hud text-[13px] font-bold uppercase" style={{ color: t.mutedColor }}>
                            {row.killPts} ELIM
                          </span>
                          <span className="col-span-3 text-right bc-display text-[32px] font-black leading-none" style={{ color: idx === 0 ? t.accentHex : t.panelStyle.color }}>
                            {row.totalPts} <span className="text-[14px]">PTS</span>
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
                {renderFooterBar("POST-MATCH OFFICIAL RECAP • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            14. TOP 3 CHAMPIONSHIP PODIUM (AAA 3-STEP STAGE)
            ============================================================ */}
        {scene === "podium" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              className="bc-chamfer w-full max-w-[1220px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 30px 95px rgba(0,0,0,0.78), 0 0 70px ${t.accentHex}44`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("CHAMPIONS PODIUM", "FINAL TOP 3")}
                <div
                  aria-hidden="true"
                  className="bc-display pointer-events-none absolute inset-x-0 bottom-8 text-center select-none text-[190px] font-black leading-none opacity-[0.04]"
                  style={{ color: t.accentHex }}
                >
                  CHAMPIONS
                </div>

                <div className="relative z-10 grid items-end gap-5 px-8 pb-8 pt-12 md:grid-cols-3">
                  {[
                    { row: standings[1], pos: 2, label: "RUNNER-UP", h: "min-h-[260px]", metal: "#cbd5e1" },
                    { row: standings[0], pos: 1, label: "CHAMPION", h: "min-h-[340px]", metal: t.accentHex },
                    { row: standings[2], pos: 3, label: "2ND RUNNER-UP", h: "min-h-[225px]", metal: "#cd7f32" },
                  ].map(({ row, pos, label, h, metal }, idx) => (
                    <motion.div
                      key={pos}
                      initial={{ y: 50, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: pos === 1 ? 0.15 : 0.05 * idx, type: "spring", stiffness: 220, damping: 24 }}
                      className={`bc-chamfer flex flex-col justify-between overflow-hidden ${h}`}
                      style={{
                        backgroundColor: pos === 1 ? t.highlightBg : t.subStyle.backgroundColor,
                        border: `2px solid ${metal}`,
                        boxShadow: pos === 1 ? `0 0 50px ${t.accentHex}44` : "none",
                      }}
                    >
                      <div
                        className="flex items-center justify-between px-5 py-3"
                        style={
                          pos === 1
                            ? { backgroundImage: t.headerBg, color: t.headerText }
                            : { backgroundColor: "rgba(0,0,0,0.35)", color: metal }
                        }
                      >
                        <span className="bc-display text-[22px] font-black tracking-[0.1em]">
                          {label}
                        </span>
                        {pos === 1 && <Trophy className="h-5 w-5" />}
                      </div>

                      <div className="flex flex-1 flex-col items-center justify-center px-5 py-5 text-center">
                        <span
                          className="bc-display text-[72px] font-black leading-[0.8]"
                          style={{ color: metal }}
                        >
                          #{pos}
                        </span>
                        <h3 className="bc-display mt-3 truncate text-[36px] font-black leading-[0.95]">
                          {row?.teamName || "TBD"}
                        </h3>
                        <p className="bc-hud mt-1 text-[13px] font-bold uppercase tracking-[0.18em]" style={{ color: t.mutedColor }}>
                          [{row?.teamTag || "---"}]
                        </p>
                      </div>

                      <div
                        className="grid grid-cols-3 gap-px border-t"
                        style={{ borderColor: t.dividerColor, backgroundColor: t.dividerColor }}
                      >
                        {[
                          { l: "W", v: row?.booyahs ?? 0 },
                          { l: "Elim", v: row?.killPts ?? 0 },
                          { l: "Pts", v: row?.totalPts ?? 0 },
                        ].map((s) => (
                          <div key={s.l} className="py-2.5 text-center" style={{ backgroundColor: t.panelStyle.backgroundColor }}>
                            <p className="bc-hud text-[10px] font-bold uppercase" style={{ color: t.mutedColor }}>
                              {s.l}
                            </p>
                            <p className="bc-display text-[26px] font-black leading-none" style={{ color: metal }}>
                              {s.v}
                            </p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
                {renderFooterBar("OFFICIAL TOURNAMENT PODIUM • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            15. SQUAD WALKOUT / CONTENDER SPOTLIGHT BANNERS
            ============================================================ */}
        {scene === "team_intro" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-[1260px] space-y-4"
            >
              <div className="bc-chamfer-sm" style={plateBorder(true)}>
                <div className="bc-chamfer-sm flex items-center justify-between px-7 py-3" style={{ backgroundImage: t.headerBg, color: t.headerText }}>
                  <span className="bc-display text-[30px] font-black tracking-[0.12em]">
                    TOP CONTENDERS · SQUADS TO WATCH
                  </span>
                  <span className="bc-hud text-[13px] font-bold uppercase">{eventTitle}</span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {standings.slice(0, 4).map((row, idx) => (
                  <motion.div
                    key={row.teamId}
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.08 * idx }}
                    className="bc-chamfer shadow-2xl"
                    style={plateBorder(idx === 0)}
                  >
                    <div
                      className={`bc-chamfer bc-carbon relative flex min-h-[380px] flex-col justify-between overflow-hidden p-6 ${fxCardCls}`}
                      style={plateInner}
                    >
                      <div
                        aria-hidden="true"
                        className="bc-display pointer-events-none absolute -right-3 top-6 select-none text-[120px] font-black leading-none opacity-[0.07]"
                        style={{ color: row.logoAccent || t.accentHex }}
                      >
                        0{row.rank}
                      </div>

                      <div>
                        <span
                          className="bc-slant-pill inline-block px-3 py-0.5 bc-hud text-[11px] font-bold uppercase"
                          style={{ backgroundColor: row.logoAccent, color: "#fff" }}
                        >
                          SEED #0{row.rank}
                        </span>
                        <h3 className="bc-display mt-5 text-[42px] font-black leading-[0.88]">
                          {row.teamName}
                        </h3>
                        <p className="bc-hud mt-1 text-[14px] font-bold uppercase" style={{ color: t.accentHex }}>
                          [{row.teamTag}]
                        </p>
                      </div>

                      <div className="space-y-3 border-t pt-4" style={{ borderColor: t.dividerColor }}>
                        <div className="flex items-end justify-between">
                          <span className="bc-hud text-[11px] font-bold uppercase" style={{ color: t.mutedColor }}>
                            Total Pts
                          </span>
                          <span className="bc-display text-[48px] font-black leading-[0.82]" style={{ color: t.accentHex }}>
                            {row.totalPts}
                          </span>
                        </div>
                        <div className="flex justify-between bc-hud text-[12px] font-bold uppercase" style={{ color: t.mutedColor }}>
                          <span>Booyahs: <b style={{ color: t.panelStyle.color }}>{row.booyahs}</b></span>
                          <span>Elims: <b style={{ color: t.panelStyle.color }}>{row.killPts}</b></span>
                        </div>
                        <div className="h-1.5 w-full" style={{ backgroundColor: t.dividerColor }}>
                          <div
                            className="h-full"
                            style={{
                              width: `${Math.max(12, Math.round((row.totalPts / maxPts) * 100))}%`,
                              backgroundImage: t.headerRule,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            16. TOURNAMENT STATS WALL (AAA ANALYTICS)
            ============================================================ */}
        {scene === "stats_board" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.75), 0 0 50px ${t.accentHex}33`,
              }}
            >
              <div className={`bc-chamfer bc-carbon overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("TOURNAMENT STATS", "ANALYTICS WALL")}
                <div className="space-y-5 p-6">
                  {/* 4 Hero KPIs */}
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                      {
                        label: "Total Eliminations",
                        value: standings.reduce((s, r) => s + r.killPts, 0),
                      },
                      {
                        label: "Total Booyahs",
                        value: standings.reduce((s, r) => s + r.booyahs, 0),
                      },
                      {
                        label: "Kill Leader",
                        value: killLeaders[0]?.teamTag || "—",
                        sub: `${killLeaders[0]?.killPts ?? 0} ELIMS`,
                      },
                      {
                        label: "Points Leader",
                        value: topRow?.teamTag || "—",
                        sub: `${topRow?.totalPts ?? 0} PTS`,
                      },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="bc-chamfer-sm p-5"
                        style={{
                          backgroundColor: t.subStyle.backgroundColor,
                          borderTop: `3px solid ${t.accentHex}`,
                        }}
                      >
                        <p className="bc-hud text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: t.mutedColor }}>
                          {kpi.label}
                        </p>
                        <p className="bc-display mt-1 text-[48px] font-black leading-[0.88]" style={{ color: t.accentHex }}>
                          {kpi.value}
                        </p>
                        {kpi.sub && (
                          <p className="bc-hud mt-1 text-[11px] font-bold uppercase" style={{ color: t.panelStyle.color }}>
                            {kpi.sub}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Place vs Elim Stacked Bar Race (Top 6) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-1 bc-hud text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: t.mutedColor }}>
                      <span>POINTS BREAKDOWN · TOP 6 SQUADS</span>
                      <span className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5" style={{ backgroundColor: t.accentHex }} /> Place Pts
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5" style={{ backgroundColor: t.accentSecondaryHex }} /> Elim Pts
                        </span>
                      </span>
                    </div>
                    {standings.slice(0, 6).map((row) => {
                      const placeW = Math.round((row.placementPts / maxPts) * 100);
                      const killW = Math.round((row.killPts / maxPts) * 100);
                      return (
                        <div key={row.teamId} className="grid grid-cols-12 items-center gap-3">
                          <span className="col-span-3 truncate bc-display text-[22px] font-black leading-none">
                            #{row.rank} {row.teamName}
                          </span>
                          <div className="col-span-7 flex h-6 overflow-hidden" style={{ backgroundColor: t.subStyle.backgroundColor }}>
                            <div style={{ width: `${placeW}%`, backgroundColor: t.accentHex }} />
                            <div style={{ width: `${killW}%`, backgroundColor: t.accentSecondaryHex }} />
                          </div>
                          <span className="col-span-2 text-right bc-display text-[24px] font-black leading-none" style={{ color: t.panelStyle.color }}>
                            {row.totalPts} PTS
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {renderFooterBar("LIVE ANALYTICS • UPDATED AUTOMATICALLY")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            17. STREAM OUTRO / GG WP CLOSING SCREEN
            ============================================================ */}
        {scene === "ending" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bc-chamfer w-full max-w-[1180px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 30px 95px rgba(0,0,0,0.78), 0 0 70px ${t.accentHex}44`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden p-10 text-center ${fxCardCls}`} style={plateInner}>
                <div
                  aria-hidden="true"
                  className="bc-display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-[240px] font-black leading-none opacity-[0.05]"
                  style={{ color: t.accentHex }}
                >
                  GG WP
                </div>

                <div className="relative z-10">
                  <BrandLogo className="mx-auto h-16 w-16" inverted={!t.isLight} />
                  <p className="bc-hud mt-4 text-[13px] font-bold uppercase tracking-[0.28em]" style={{ color: t.accentHex }}>
                    {eventTitle}
                  </p>
                  <h1 className="bc-display mt-2 text-[78px] font-black leading-[0.86] drop-shadow">
                    THANKS FOR WATCHING
                  </h1>

                  {standings.length > 0 && (
                    <div className="mx-auto mt-8 grid max-w-[820px] gap-3 sm:grid-cols-3">
                      {standings.slice(0, 3).map((row) => (
                        <div
                          key={row.teamId}
                          className="bc-chamfer-sm p-4"
                          style={{
                            backgroundColor: row.rank === 1 ? t.highlightBg : t.subStyle.backgroundColor,
                            border: `1px solid ${row.rank === 1 ? t.accentHex : t.dividerColor}`,
                          }}
                        >
                          <p className="bc-hud text-[10px] font-bold uppercase" style={{ color: t.mutedColor }}>
                            #{row.rank} PLACE
                          </p>
                          <p className="bc-display mt-1 truncate text-[26px] font-black leading-none">
                            {row.teamName}
                          </p>
                          <p className="bc-display mt-1 text-[28px] font-black leading-none" style={{ color: t.accentHex }}>
                            {row.totalPts} PTS
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-8 flex flex-wrap items-center justify-center gap-4 bc-hud text-[14px] font-bold uppercase tracking-[0.16em]" style={{ color: t.mutedColor }}>
                    <span>IG: @DRAGONHEXESPORTS</span>
                    <span style={{ color: t.accentHex }}>•</span>
                    <span>YT: @DRAGONHEXESPORTS</span>
                    <span style={{ color: t.accentHex }}>•</span>
                    <span>CUTTACK, ODISHA</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            18. TOURNAMENT FORMAT & PROCESS EXPLAINED
            ============================================================ */}
        {scene === "format" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.78), 0 0 60px ${t.accentHex}38`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("TOURNAMENT FORMAT", "ROAD TO CHAMPION")}
                <div
                  aria-hidden="true"
                  className="bc-display pointer-events-none absolute -right-6 bottom-12 select-none text-[190px] font-black leading-none opacity-[0.04]"
                  style={{ color: t.accentHex }}
                >
                  FORMAT
                </div>

                <div className="relative z-10 space-y-6 p-7">
                  {/* 4-Stage Pipeline */}
                  <div className="grid gap-3 md:grid-cols-4">
                    {[
                      {
                        step: "01",
                        title: "OPEN QUALIFIERS",
                        tag: "GROUP STAGE",
                        detail: "Registered squads split into lobbies. 3 matches played across rotation maps.",
                        advance: "TOP 6 / LOBBY ADVANCE",
                      },
                      {
                        step: "02",
                        title: "PLAY-INS",
                        tag: "ELIMINATION",
                        detail: "Qualified teams face off in high-intensity lobby battles with cumulative points.",
                        advance: "TOP 12 ADVANCE",
                      },
                      {
                        step: "03",
                        title: "SEMIFINALS",
                        tag: "POINT RACE",
                        detail: "6-match series under official 6+6 LAN scoring rules to determine finalists.",
                        advance: "TOP 12 TO FINALS",
                      },
                      {
                        step: "04",
                        title: "GRAND FINALS",
                        tag: "CHAMPIONSHIP",
                        detail: `${mapsList.length}-map finals showdown${data.format === "CHAMPION_RUSH" ? ` · Rush Target ${rushTarget} pts` : " · Highest total points wins"}.`,
                        advance: "CROWNED CHAMPION",
                      },
                    ].map((st, idx) => (
                      <motion.div
                        key={st.step}
                        initial={{ y: 28, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.08 * idx }}
                        className="relative flex flex-col justify-between bc-chamfer-sm p-5"
                        style={{
                          backgroundColor: idx === 3 ? t.highlightBg : t.subStyle.backgroundColor,
                          borderTop: `3px solid ${idx === 3 ? t.accentHex : t.accentSecondaryHex}`,
                          borderLeft: `1px solid ${idx === 3 ? t.accentHex : t.dividerColor}`,
                          borderRight: `1px solid ${idx === 3 ? t.accentHex : t.dividerColor}`,
                          borderBottom: `1px solid ${idx === 3 ? t.accentHex : t.dividerColor}`,
                        }}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="bc-display text-[48px] font-black leading-[0.82]" style={{ color: t.accentHex }}>
                              {st.step}
                            </span>
                            <span
                              className="bc-slant-pill px-2.5 py-0.5 bc-hud text-[10px] font-bold uppercase"
                              style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                            >
                              {st.tag}
                            </span>
                          </div>
                          <h3 className="bc-display mt-3 text-[28px] font-black leading-[0.94]">
                            {st.title}
                          </h3>
                          <p className="bc-hud mt-2 text-[13px] font-medium leading-snug" style={{ color: t.mutedColor }}>
                            {st.detail}
                          </p>
                        </div>

                        <div
                          className="mt-5 flex items-center justify-between border-t pt-3 bc-hud text-[11px] font-bold uppercase tracking-wider"
                          style={{ borderColor: t.dividerColor, color: t.panelStyle.color }}
                        >
                          <span>{st.advance}</span>
                          {idx < 3 ? (
                            <ArrowRight className="h-4 w-4 shrink-0" style={{ color: t.accentHex }} />
                          ) : (
                            <Trophy className="h-4 w-4 shrink-0" style={{ color: t.accentHex }} />
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Quick Format Spec Strip */}
                  <div
                    className="grid grid-cols-2 gap-px md:grid-cols-4"
                    style={{ backgroundColor: t.dividerColor, border: `1px solid ${t.dividerColor}` }}
                  >
                    {[
                      { label: "MODE / FORMAT", value: (data.format || "BR SQUAD").replace(/_/g, " ") },
                      { label: "TIER", value: (data.tier || "OFFICIAL").replace(/_/g, " ") },
                      { label: "MAP COUNT", value: `${mapsList.length} MATCHES` },
                      { label: "SCORING RULE", value: "12 PT BOOYAH • +1 ELIM" },
                    ].map((cell) => (
                      <div key={cell.label} className="px-5 py-3.5" style={{ backgroundColor: t.panelStyle.backgroundColor }}>
                        <p className="bc-hud text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: t.mutedColor }}>
                          {cell.label}
                        </p>
                        <p className="bc-display mt-0.5 text-[24px] font-black leading-none" style={{ color: t.accentHex }}>
                          {cell.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                {renderFooterBar("OFFICIAL COMPETITION STRUCTURE • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            19. PRIZE POOL DISTRIBUTION (HERO + SPLIT BARS)
            ============================================================ */}
        {scene === "prize_pool" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 30px 95px rgba(0,0,0,0.8), 0 0 65px ${t.accentHex}42`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("PRIZE POOL", "PAYOUT BREAKDOWN")}
                <div className="grid gap-6 p-7 lg:grid-cols-12">
                  {/* Hero Total Prize Column */}
                  <div
                    className="bc-chamfer flex flex-col justify-between p-7 lg:col-span-5"
                    style={{
                      backgroundImage: t.headerBg,
                      color: t.headerText,
                      boxShadow: `0 0 45px ${t.accentHex}44`,
                    }}
                  >
                    <div className="flex items-center gap-2 bc-hud text-[12px] font-bold uppercase tracking-[0.22em]">
                      <Award className="h-4 w-4" />
                      <span>TOTAL PRIZE POOL</span>
                    </div>
                    <div className="my-6">
                      <p className="bc-display text-[84px] font-black leading-[0.84] tracking-tight drop-shadow">
                        {formatInr(resolvedPrizePool)}
                      </p>
                      <p className="bc-hud mt-3 text-[13px] font-bold uppercase tracking-[0.16em] opacity-85">
                        {eventTitle}
                      </p>
                    </div>
                    <div className="border-t border-white/25 pt-4 bc-hud text-[11px] font-bold uppercase tracking-[0.18em] opacity-90">
                      TOP 12 SQUADS + TOURNAMENT MVP
                    </div>
                  </div>

                  {/* Payout Distribution Rows */}
                  <div className="flex flex-col justify-between gap-2.5 lg:col-span-7">
                    {[
                      { pos: "#01", title: "CHAMPION", pct: 40, note: "Grand Finals Winner", color: t.accentHex },
                      { pos: "#02", title: "RUNNER-UP", pct: 22, note: "2nd Place Overall", color: "#cbd5e1" },
                      { pos: "#03", title: "2ND RUNNER-UP", pct: 14, note: "3rd Place Overall", color: "#cd7f32" },
                      { pos: "#04–06", title: "FINALIST BONUS", pct: 12, note: "Split across 4th–6th", color: t.accentSecondaryHex },
                      { pos: "#07–12", title: "PLACEMENT SHARE", pct: 6, note: "Split across 7th–12th", color: t.mutedColor },
                      { pos: "MVP", title: "MOST VALUABLE PLAYER", pct: 6, note: "Highest Eliminations & Impact", color: t.accentHex },
                    ].map((tier, idx) => (
                      <motion.div
                        key={tier.pos}
                        initial={{ x: 24, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.06 * idx }}
                        className="bc-chamfer-sm relative overflow-hidden px-5 py-3"
                        style={{
                          backgroundColor: idx === 0 ? t.highlightBg : t.subStyle.backgroundColor,
                          borderLeft: `4px solid ${tier.color}`,
                        }}
                      >
                        <div className="relative z-10 flex items-center justify-between gap-4">
                          <div className="flex min-w-0 items-center gap-4">
                            <span className="bc-display w-16 shrink-0 text-[28px] font-black leading-none" style={{ color: tier.color }}>
                              {tier.pos}
                            </span>
                            <div className="min-w-0">
                              <p className="bc-display truncate text-[24px] font-black leading-none">
                                {tier.title}
                              </p>
                              <p className="bc-hud mt-0.5 truncate text-[11px] font-bold uppercase" style={{ color: t.mutedColor }}>
                                {tier.note}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="bc-display text-[32px] font-black leading-none" style={{ color: idx === 0 ? t.accentHex : t.panelStyle.color }}>
                              {formatInr((resolvedPrizePool * tier.pct) / 100)}
                            </p>
                            <p className="bc-hud text-[10px] font-bold uppercase" style={{ color: tier.color }}>
                              {tier.pct}% SHARE
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 h-1.5 w-full" style={{ backgroundColor: t.dividerColor }}>
                          <div
                            className="h-full"
                            style={{ width: `${Math.min(100, tier.pct * 2.3)}%`, backgroundColor: tier.color }}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
                {renderFooterBar("PRIZE PAYOUTS VERIFIED POST-TOURNAMENT • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            20. POINT MATRIX / SCORING SYSTEM EXPLAINED
            ============================================================ */}
        {scene === "scoring" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.78), 0 0 55px ${t.accentHex}34`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("POINT SYSTEM", "OFFICIAL 6+6 LAN MATRIX")}
                <div className="grid gap-6 p-7 lg:grid-cols-12">
                  {/* Placement Matrix (2 columns of 6) */}
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-7">
                    {[
                      { rank: 1, pts: 12, label: "BOOYAH" },
                      { rank: 2, pts: 9, label: "2ND PLACE" },
                      { rank: 3, pts: 8, label: "3RD PLACE" },
                      { rank: 4, pts: 7, label: "4TH PLACE" },
                      { rank: 5, pts: 6, label: "5TH PLACE" },
                      { rank: 6, pts: 5, label: "6TH PLACE" },
                      { rank: 7, pts: 4, label: "7TH PLACE" },
                      { rank: 8, pts: 3, label: "8TH PLACE" },
                      { rank: 9, pts: 2, label: "9TH PLACE" },
                      { rank: 10, pts: 1, label: "10TH PLACE" },
                      { rank: 11, pts: 0, label: "11TH PLACE" },
                      { rank: 12, pts: 0, label: "12TH PLACE" },
                    ].map((row) => (
                      <div
                        key={row.rank}
                        className="bc-row-slant flex items-center justify-between px-4 py-2.5"
                        style={{
                          backgroundColor: row.rank === 1 ? t.highlightBg : t.subStyle.backgroundColor,
                          borderLeft: `4px solid ${row.rank === 1 ? t.accentHex : row.rank <= 3 ? t.accentSecondaryHex : t.dividerColor}`,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span className="bc-display w-10 text-[28px] font-black leading-none" style={{ color: row.rank === 1 ? t.accentHex : t.mutedColor }}>
                            #{row.rank}
                          </span>
                          <span className="bc-hud text-[12px] font-bold uppercase tracking-[0.14em]">
                            {row.label}
                          </span>
                        </div>
                        <span className="bc-display text-[32px] font-black leading-none" style={{ color: row.rank <= 3 ? t.accentHex : t.panelStyle.color }}>
                          {row.pts} <span className="text-[13px]">PTS</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Elimination + Tiebreak Rules */}
                  <div className="flex flex-col gap-4 lg:col-span-5">
                    <div
                      className="bc-chamfer p-6 text-center"
                      style={{ backgroundImage: t.headerBg, color: t.headerText }}
                    >
                      <div className="flex items-center justify-center gap-2 bc-hud text-[12px] font-bold uppercase tracking-[0.22em]">
                        <Crosshair className="h-4 w-4" />
                        <span>ELIMINATION BONUS</span>
                      </div>
                      <p className="bc-display mt-2 text-[78px] font-black leading-[0.84]">
                        +1 PT
                      </p>
                      <p className="bc-hud mt-2 text-[12px] font-bold uppercase tracking-[0.16em] opacity-90">
                        PER CONFIRMED KILL / ELIMINATION
                      </p>
                    </div>

                    <div
                      className="bc-chamfer flex-1 p-5"
                      style={{ backgroundColor: t.subStyle.backgroundColor, border: `1px solid ${t.dividerColor}` }}
                    >
                      <div className="flex items-center gap-2 bc-hud text-[12px] font-bold uppercase tracking-[0.18em]" style={{ color: t.accentHex }}>
                        <Target className="h-4 w-4" />
                        <span>TIEBREAKER PRIORITY</span>
                      </div>
                      <div className="mt-3 space-y-2">
                        {[
                          "01  Total Booyahs Won",
                          "02  Cumulative Placement Points",
                          "03  Cumulative Elimination Points",
                          "04  Best Rank in Final Match",
                        ].map((rule) => (
                          <div
                            key={rule}
                            className="border-b pb-2 bc-hud text-[14px] font-bold uppercase tracking-wide last:border-b-0 last:pb-0"
                            style={{ borderColor: t.dividerColor }}
                          >
                            {rule}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                {renderFooterBar("FFWS / OFFICIAL ESPORTS SCORING STANDARD • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            21. LOBBY ROSTER / 12-SLOT DROP-IN GRID
            ============================================================ */}
        {scene === "roster" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.78), 0 0 55px ${t.accentHex}34`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("LOBBY ROSTER", `12-SLOT DROP LIST • ${activeMap}`)}
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {Array.from({ length: 12 }).map((_, i) => {
                      const row = standings[i];
                      const slotNo = String(i + 1).padStart(2, "0");
                      return (
                        <motion.div
                          key={slotNo}
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          transition={{ delay: 0.03 * i }}
                          className="bc-chamfer-sm flex flex-col justify-between p-4"
                          style={{
                            backgroundColor: row ? t.subStyle.backgroundColor : "rgba(0,0,0,0.22)",
                            borderLeft: `4px solid ${row ? row.logoAccent || t.accentHex : t.dividerColor}`,
                            borderTop: `1px solid ${t.dividerColor}`,
                            borderRight: `1px solid ${t.dividerColor}`,
                            borderBottom: `1px solid ${t.dividerColor}`,
                            opacity: row ? 1 : 0.65,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="bc-hud text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: row ? t.accentHex : t.mutedColor }}>
                              SLOT {slotNo}
                            </span>
                            {row && (
                              <span
                                className="bc-slant-pill px-2 py-0.5 bc-hud text-[10px] font-bold uppercase"
                                style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                              >
                                [{row.teamTag}]
                              </span>
                            )}
                          </div>
                          <h3 className="bc-display mt-2.5 truncate text-[28px] font-black leading-[0.92]">
                            {row ? row.teamName : "OPEN SLOT"}
                          </h3>
                          <div className="mt-3 flex items-center justify-between border-t pt-2 bc-hud text-[11px] font-bold uppercase" style={{ borderColor: t.dividerColor, color: t.mutedColor }}>
                            <span>{row ? `SEED #${row.rank}` : "AWAITING"}</span>
                            <span style={{ color: row ? t.panelStyle.color : t.mutedColor }}>
                              {row ? `${row.totalPts} PTS` : "—"}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
                {renderFooterBar("CHECK-IN LOCKED 15 MIN PRIOR TO DROP • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            22. MATCH SCHEDULE / BROADCAST DAY TIMELINE
            ============================================================ */}
        {scene === "schedule" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.78), 0 0 55px ${t.accentHex}34`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("MATCH SCHEDULE", "TODAY'S BROADCAST LINEUP")}
                <div className="p-6">
                  <div className="grid gap-2.5">
                    {mapsList.slice(0, 6).map((m, idx) => {
                      const isLive = m.status === "LIVE";
                      const isDone = m.status === "COMPLETED";
                      return (
                        <motion.div
                          key={m.matchNumber}
                          initial={{ x: -24, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: 0.05 * idx }}
                          className="bc-row-slant grid grid-cols-12 items-center gap-3 px-5 py-3.5"
                          style={{
                            backgroundColor: isLive ? t.highlightBg : t.subStyle.backgroundColor,
                            borderLeft: `5px solid ${isLive ? t.accentHex : isDone ? t.accentSecondaryHex : t.dividerColor}`,
                            boxShadow: isLive ? `0 0 28px ${t.accentHex}30` : "none",
                          }}
                        >
                          <div className="col-span-2 flex items-center gap-2">
                            <Calendar className="h-4 w-4 shrink-0" style={{ color: isLive ? t.accentHex : t.mutedColor }} />
                            <span className="bc-display text-[30px] font-black leading-none" style={{ color: isLive ? t.accentHex : t.panelStyle.color }}>
                              M{m.matchNumber}
                            </span>
                          </div>
                          <div className="col-span-4 flex min-w-0 items-center gap-3">
                            <img
                              src={getFreeFireMapImage(m.map)}
                              alt={m.map}
                              className="h-10 w-10 shrink-0 rounded-[2px] border object-cover"
                              style={{ borderColor: isLive ? t.accentHex : t.dividerColor }}
                            />
                            <p className="bc-display truncate text-[30px] font-black uppercase leading-none">
                              {m.map}
                            </p>
                          </div>
                          <div className="col-span-3 truncate bc-hud text-[13px] font-bold uppercase tracking-wider" style={{ color: isDone ? t.accentSecondaryHex : t.mutedColor }}>
                            {isDone && m.winnerName
                              ? `BOOYAH: ${m.winnerName}`
                              : isLive
                              ? "IN PROGRESS"
                              : "UPCOMING DROP"}
                          </div>
                          <div className="col-span-3 text-right">
                            <span
                              className="bc-slant-pill inline-flex items-center gap-1.5 px-3.5 py-1 bc-hud text-[11px] font-bold uppercase"
                              style={
                                isLive
                                  ? { backgroundColor: t.accentHex, color: "#0b0a0e" }
                                  : isDone
                                  ? { backgroundColor: t.accentSecondaryHex, color: "#0b0a0e" }
                                  : { backgroundColor: "rgba(255,255,255,0.08)", color: t.mutedColor }
                              }
                            >
                              {isLive && <Radio className="h-3.5 w-3.5 animate-pulse" />}
                              {isLive ? "LIVE NOW" : isDone ? "FINAL" : "SCHEDULED"}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t pt-4 bc-hud text-[12px] font-bold uppercase tracking-[0.18em]" style={{ borderColor: t.dividerColor, color: t.mutedColor }}>
                    <span className="inline-flex items-center gap-2">
                      <Users className="h-4 w-4" style={{ color: t.accentHex }} />
                      CHECK-IN: 30 MIN BEFORE M1
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Clock className="h-4 w-4" style={{ color: t.accentHex }} />
                      10 MIN INTERMISSION BETWEEN MAPS
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Trophy className="h-4 w-4" style={{ color: t.accentHex }} />
                      AWARDS IMMEDIATELY AFTER FINAL MAP
                    </span>
                  </div>
                </div>
                {renderFooterBar("ALL TIMES LIVE UPDATED • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* ============================================================
            23. RULEBOOK / FAIR PLAY COMPLIANCE
            ============================================================ */}
        {scene === "rules" && (
          <div className="flex h-full w-full items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bc-chamfer w-full max-w-[1260px]"
              style={{
                ...plateBorder(true),
                boxShadow: `0 28px 90px rgba(0,0,0,0.78), 0 0 55px ${t.accentHex}34`,
              }}
            >
              <div className={`bc-chamfer bc-carbon relative overflow-hidden ${fxCardCls}`} style={plateInner}>
                {renderMasthead("TOURNAMENT RULES", "FAIR PLAY & INTEGRITY")}
                <div className="p-7">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[
                      {
                        num: "01",
                        title: "MOBILE DEVICES ONLY",
                        desc: "Strictly smartphones/allowed devices. Emulators, scripts, triggers, or third-party injectors result in instant disqualification.",
                      },
                      {
                        num: "02",
                        title: "ZERO TEAMING OR HACKS",
                        desc: "Cross-squad teaming, stream sniping, bug abuse, or modified APKs carry permanent bans from DragonHex events.",
                      },
                      {
                        num: "03",
                        title: "SLOT & ROSTER LOCK",
                        desc: "Players must sit in assigned slot numbers using registered IGN & UID. Late swaps require admin approval before launch.",
                      },
                      {
                        num: "04",
                        title: "REMAKE PROTOCOL",
                        desc: "Remakes occur only if 3+ squads disconnect before the first safe zone shrink due to verified server issues.",
                      },
                      {
                        num: "05",
                        title: "SCREENSHOT PROOF",
                        desc: "Squad captains must capture end-game scoreboards for verification. Official observer stats override unverified claims.",
                      },
                      {
                        num: "06",
                        title: "RESPECT & DISPUTES",
                        desc: "Submit disputes within 10 minutes via the DragonHex Report portal. Referee and admin rulings are final.",
                      },
                    ].map((r, idx) => (
                      <motion.div
                        key={r.num}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.05 * idx }}
                        className="bc-chamfer-sm flex flex-col gap-2.5 p-5"
                        style={{
                          backgroundColor: t.subStyle.backgroundColor,
                          borderTop: `3px solid ${idx % 2 === 0 ? t.accentHex : t.accentSecondaryHex}`,
                          borderLeft: `1px solid ${t.dividerColor}`,
                          borderRight: `1px solid ${t.dividerColor}`,
                          borderBottom: `1px solid ${t.dividerColor}`,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="bc-display text-[38px] font-black leading-[0.82]" style={{ color: t.accentHex }}>
                            {r.num}
                          </span>
                          <ShieldCheck className="h-5 w-5" style={{ color: t.accentSecondaryHex }} />
                        </div>
                        <h3 className="bc-display text-[26px] font-black leading-[0.95]">
                          {r.title}
                        </h3>
                        <p className="bc-hud text-[13px] font-medium leading-snug" style={{ color: t.mutedColor }}>
                          {r.desc}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
                {renderFooterBar("OFFICIAL INTEGRITY POLICY • DRAGONHEX ESPORTS")}
              </div>
            </motion.div>
          </div>
        )}

        {/* Auto-firing Booyah Toast on live scenes */}
        <AnimatePresence>
          {(scene === "standings" || scene === "rail" || scene === "topbar") && data.booyahBanner && (
            <motion.div
              key={data.booyahBanner.triggeredAt}
              initial={{ y: 120, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 120, opacity: 0 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2"
            >
              <div className="bc-chamfer-sm shadow-2xl" style={plateBorder(true)}>
                <div className="bc-chamfer-sm flex overflow-hidden" style={plateInner}>
                  <div className="flex items-center justify-center px-6" style={{ backgroundImage: t.headerBg, color: t.headerText }}>
                    <Trophy className="h-8 w-8" />
                  </div>
                  <div className="px-8 py-3">
                    <p className="bc-hud text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: t.accentHex }}>
                      MATCH {data.booyahBanner.matchNumber} BOOYAH
                    </p>
                    <p className="bc-display text-[44px] font-black leading-[0.88]">
                      {data.booyahBanner.teamName}
                    </p>
                  </div>
                  <div className="flex flex-col items-center justify-center px-6" style={t.subStyle}>
                    <span className="bc-hud text-[10px] font-bold uppercase">Elims</span>
                    <span className="bc-display text-[38px] font-black leading-none" style={{ color: t.accentHex }}>
                      {data.booyahBanner.kills}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
