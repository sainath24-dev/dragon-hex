"use client";

import { use, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Crosshair,
  Flame,
  MapPin,
  Radio,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { BroadcastFxLayer, type BroadcastFxLevel } from "@/components/broadcast-fx-layer";
import { PixelMosaic } from "@/components/pixel-mosaic";
import {
  resolveBroadcastScene,
  resolveBroadcastTheme,
  type BroadcastSceneKey,
  type BroadcastThemeSpec,
} from "@/lib/broadcast-config";
import type { LiveMatchSummary, LiveTournamentPayload } from "@/lib/realtime";

/**
 * Official-grade frameless transparent OBS Studio / vMix Browser-Source Overlay (1920x1080).
 *
 * Scenes (?scene=):
 *   starting | caster | matchup | map_rotation |
 *   topbar | rail | lowerthird |
 *   booyah | mvp | standings | champion_rush | break
 *
 * Themes (?theme=):
 *   dark | light | ffws_fire | ffws_gold | ffic_cyber | booyah_emerald
 *
 * Optional params:
 *   ?mins=5                (countdown minutes for starting/break)
 *   ?target=80             (Champion Rush match point threshold)
 *   ?casters=Name+1,Name+2 (talent labels for caster desk)
 */
export default function ObsOverlayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [data, setData] = useState<LiveTournamentPayload | null>(null);
  const [scene, setScene] = useState<BroadcastSceneKey>("standings");
  const [themeSpec, setThemeSpec] = useState<BroadcastThemeSpec>(() => resolveBroadcastTheme("dark"));
  const [fxLevel, setFxLevel] = useState<BroadcastFxLevel>("high");
  const [rushTarget, setRushTarget] = useState(80);
  const [casterNames, setCasterNames] = useState<[string, string]>(["Caster 01", "Analyst 02"]);
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    setScene(resolveBroadcastScene(qs.get("scene")));
    setThemeSpec(resolveBroadcastTheme(qs.get("theme")));
    const rawFx = qs.get("fx");
    if (rawFx === "off" || rawFx === "low" || rawFx === "high") {
      setFxLevel(rawFx);
    }

    const targetParam = Number(qs.get("target"));
    if (Number.isFinite(targetParam) && targetParam >= 10 && targetParam <= 500) {
      setRushTarget(Math.round(targetParam));
    }

    const minsParam = Number(qs.get("mins"));
    if (Number.isFinite(minsParam) && minsParam >= 1 && minsParam <= 120) {
      setSecondsLeft(Math.round(minsParam * 60));
    }

    const castersParam = qs.get("casters");
    if (castersParam) {
      const parts = castersParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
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
  const eventTitle = data.title || slug.replace(/-/g, " ");
  const maxPts = Math.max(1, ...data.standings.map((r) => r.totalPts));
  const topRow = data.standings[0];
  const latestNotice = data.feed[0]?.headline || "";
  const activeMap =
    data.matchesSummary?.find((m) => m.matchNumber === data.activeMatchNumber)?.map ||
    data.maps?.[Math.max(0, data.activeMatchNumber - 1) % Math.max(1, data.maps.length)] ||
    "Bermuda";
  const mapsList: LiveMatchSummary[] =
    data.matchesSummary && data.matchesSummary.length > 0
      ? data.matchesSummary
      : (data.maps || ["Bermuda", "Purgatory", "Kalahari"]).map((m, i) => ({
          matchNumber: i + 1,
          map: m,
          status: i + 1 < data.activeMatchNumber ? "COMPLETED" : i + 1 === data.activeMatchNumber ? "LIVE" : "SCHEDULED",
        }));

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const killLeaders = [...data.standings].sort((a, b) => {
    if (b.killPts !== a.killPts) return b.killPts - a.killPts;
    return b.totalPts - a.totalPts;
  });

  const panelFrameStyle = {
    backgroundColor: t.panelStyle.backgroundColor,
    borderColor: t.panelStyle.borderColor,
    color: t.panelStyle.color,
  };
  const subFrameStyle = {
    backgroundColor: t.subStyle.backgroundColor,
    borderColor: t.subStyle.borderColor,
    color: t.subStyle.color,
  };

  const renderAccentRule = (h = 4) => (
    <div style={{ height: h, width: "100%", backgroundImage: t.headerRule }} />
  );

  return (
    <div className="gfx-3d-stage pointer-events-none fixed inset-0 overflow-hidden bg-transparent p-5 sm:p-7 font-sans">
      <BroadcastFxLayer themeKey={t.key} level={fxLevel} />
      <div className="relative z-10 h-full w-full">
      {/* 1. STARTING SOON / COUNTDOWN */}
      {scene === "starting" && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={`${fxLevel === "high" ? "gfx-3d-card gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : ""} w-full max-w-[1260px] overflow-hidden border shadow-2xl backdrop-blur-md`}
            style={{
              ...panelFrameStyle,
              boxShadow: `0 24px 80px rgba(0,0,0,0.6), 0 0 42px ${t.accentHex}33`,
            }}
          >
            {renderAccentRule(5)}
            <div
              className="flex flex-wrap items-center justify-between gap-4 border-b px-8 py-5"
              style={subFrameStyle}
            >
              <div className="flex items-center gap-3.5">
                <BrandLogo className="h-10 w-10" inverted={!t.isLight} />
                <div>
                  <p
                    className="font-mono text-[11px] uppercase tracking-[0.22em]"
                    style={{ color: t.accentHex }}
                  >
                    [ {data.tier || "OFFICIAL BROADCAST"} · {data.format || "SQUAD"} ]
                  </p>
                  <p className="text-[16px] font-[660]" style={{ color: t.panelStyle.color }}>
                    DragonHex Esports
                  </p>
                </div>
              </div>
              <span
                className="inline-flex items-center gap-2 border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em]"
                style={{ borderColor: t.cutlineBorder, color: t.cutlineText }}
              >
                <Radio className="h-3.5 w-3.5 animate-live-dot" /> STARTING SOON
              </span>
            </div>

            <div className="grid gap-8 px-8 py-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p
                  className="font-mono text-[12px] uppercase tracking-[0.24em]"
                  style={{ color: t.mutedColor }}
                >
                  [ LIVE TOURNAMENT ]
                </p>
                <h1 className="mt-2 text-[44px] font-[660] leading-[1.04] tracking-[-0.03em] sm:text-[62px]">
                  {eventTitle}
                </h1>
                <div className="mt-6 flex flex-wrap gap-2">
                  {mapsList.slice(0, 6).map((m) => (
                    <span
                      key={m.matchNumber}
                      className="border px-3 py-1.5 font-mono text-[11px] uppercase"
                      style={subFrameStyle}
                    >
                      M{String(m.matchNumber).padStart(2, "0")} · {m.map}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border p-8 text-center lg:col-span-5" style={subFrameStyle}>
                <p
                  className="flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.24em]"
                  style={{ color: t.mutedColor }}
                >
                  <Clock className="h-3.5 w-3.5" /> STREAM BEGINS IN
                </p>
                <p
                  className="mt-3 font-mono text-[68px] font-medium leading-none tracking-[-0.04em] tabular-nums"
                  style={{ color: t.accentHex }}
                >
                  {mm}:{ss}
                </p>
                <p
                  className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em]"
                  style={{ color: t.mutedColor }}
                >
                  {data.standings.length} SQUADS REGISTERED
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* 2. CASTER / ANALYST DESK */}
      {scene === "caster" && (
        <div className="flex h-full w-full flex-col justify-between gap-5">
          <div
            className="flex items-center justify-between border px-6 py-3 backdrop-blur-md"
            style={panelFrameStyle}
          >
            <div className="flex items-center gap-3">
              <BrandLogo className="h-8 w-8" inverted={!t.isLight} />
              <span className="text-[18px] font-[660] tracking-[-0.02em]">{eventTitle}</span>
            </div>
            <span
              className="font-mono text-[11px] uppercase tracking-[0.22em]"
              style={{ color: t.accentHex }}
            >
              [ ANALYST &amp; CASTER DESK · M{String(data.activeMatchNumber).padStart(2, "0")} ]
            </span>
          </div>

          <div className="grid flex-1 items-center gap-6 md:grid-cols-2">
            {casterNames.map((name, i) => (
              <div key={i} className="flex flex-col">
                <div
                  className="relative aspect-video w-full border-2 bg-transparent"
                  style={{ borderColor: i === 0 ? t.accentHex : t.accentSecondaryHex }}
                >
                  <div
                    className="absolute left-0 top-0 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em]"
                    style={{ backgroundColor: t.panelStyle.backgroundColor, color: t.mutedColor }}
                  >
                    CAM 0{i + 1}
                  </div>
                </div>
                <div
                  className="flex items-center justify-between border border-t-0 px-5 py-3"
                  style={panelFrameStyle}
                >
                  <div>
                    <p
                      className="font-mono text-[10px] uppercase tracking-[0.2em]"
                      style={{ color: t.accentHex }}
                    >
                      [ {i === 0 ? "PLAY-BY-PLAY CASTER" : "COLOR ANALYST"} ]
                    </p>
                    <p className="text-[22px] font-[660] tracking-[-0.02em]">{name}</p>
                  </div>
                  <div className="h-[3px] w-14" style={{ backgroundImage: t.headerRule }} />
                </div>
              </div>
            ))}
          </div>

          <div
            className="flex items-center justify-between overflow-hidden border px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em]"
            style={subFrameStyle}
          >
            <span style={{ color: t.accentHex }}>
              LEADER: {topRow ? `${topRow.teamTag} (${topRow.totalPts} PTS)` : "TBD"}
            </span>
            <span className="truncate px-4" style={{ color: t.panelStyle.color }}>
              {latestNotice || `NEXT MAP: ${activeMap}`}
            </span>
            <span>{data.standings.length} TEAMS</span>
          </div>
        </div>
      )}

      {/* 3. HEAD-TO-HEAD / VERSUS */}
      {scene === "matchup" && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-[1180px] space-y-4"
          >
            <div
              className="flex items-center justify-between border px-6 py-3 backdrop-blur-md"
              style={subFrameStyle}
            >
              <span
                className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.24em]"
                style={{ color: t.accentHex }}
              >
                <Swords className="h-4 w-4" /> HEAD-TO-HEAD · TITLE RACE
              </span>
              <span className="font-mono text-[11px] uppercase">{eventTitle}</span>
            </div>

            {data.standings.length >= 2 ? (
              <div className="grid gap-6 md:grid-cols-2">
                {data.standings.slice(0, 2).map((row, idx) => (
                  <div
                    key={row.teamId}
                    className="overflow-hidden border shadow-2xl backdrop-blur-md"
                    style={panelFrameStyle}
                  >
                    {renderAccentRule(4)}
                    <div className="p-8 text-center">
                      <p
                        className="font-mono text-[11px] uppercase tracking-[0.24em]"
                        style={{ color: t.mutedColor }}
                      >
                        [ RANK 0{row.rank} · {idx === 0 ? "LEADER" : "CHALLENGER"} ]
                      </p>
                      <h2 className="mt-2 text-[40px] font-[660] leading-none tracking-[-0.03em]">
                        {row.teamName}
                      </h2>
                      <p
                        className="mt-1 font-mono text-[14px] uppercase"
                        style={{ color: t.accentHex }}
                      >
                        [{row.teamTag}]
                      </p>
                      <p
                        className="mt-5 font-mono text-[76px] font-medium leading-none tabular-nums"
                        style={{ color: idx === 0 ? t.accentHex : t.panelStyle.color }}
                      >
                        {row.totalPts}
                      </p>
                      <p
                        className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em]"
                        style={{ color: t.mutedColor }}
                      >
                        TOTAL POINTS
                      </p>

                      <div
                        className="mt-7 grid grid-cols-3 gap-px border"
                        style={{
                          borderColor: t.panelStyle.borderColor,
                          backgroundColor: t.panelStyle.borderColor,
                        }}
                      >
                        {[
                          { label: "BOOYAHS", value: row.booyahs },
                          { label: "PLACE PTS", value: row.placementPts },
                          { label: "KILLS", value: row.killPts },
                        ].map((s) => (
                          <div key={s.label} className="p-3" style={subFrameStyle}>
                            <p className="font-mono text-[10px] uppercase">{s.label}</p>
                            <p
                              className="mt-1 font-mono text-[24px] font-medium tabular-nums"
                              style={{ color: t.panelStyle.color }}
                            >
                              {s.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border p-12 text-center font-mono text-[13px]" style={panelFrameStyle}>
                Need at least 2 scored squads for Head-to-Head.
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* 4. MAP LINEUP / ROTATION SCHEDULE */}
      {scene === "map_rotation" && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={`${fxLevel === "high" ? "gfx-3d-card gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : ""} w-full max-w-[1320px] overflow-hidden border shadow-2xl backdrop-blur-md`}
            style={panelFrameStyle}
          >
            {renderAccentRule(4)}
            <div className="flex items-center justify-between border-b px-8 py-5" style={subFrameStyle}>
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5" style={{ color: t.accentHex }} />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em]">
                    [ MAP ROTATION &amp; RESULTS ]
                  </p>
                  <h1 className="text-[30px] font-[660] leading-none tracking-[-0.02em]" style={{ color: t.panelStyle.color }}>
                    {eventTitle}
                  </h1>
                </div>
              </div>
              <span className="font-mono text-[12px] uppercase tracking-[0.18em]">
                {mapsList.length} MATCHES
              </span>
            </div>

            <div className="grid gap-4 p-8 sm:grid-cols-2 lg:grid-cols-3">
              {mapsList.map((m) => {
                const isDone = m.status === "COMPLETED";
                const isLiveMatch = m.matchNumber === data.activeMatchNumber && !isDone;
                return (
                  <div
                    key={m.matchNumber}
                    className="border p-5"
                    style={{
                      ...subFrameStyle,
                      borderColor: isLiveMatch ? t.accentHex : t.subStyle.borderColor,
                    }}
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase">
                      <span style={{ color: isLiveMatch ? t.accentHex : t.mutedColor }}>
                        MATCH {String(m.matchNumber).padStart(2, "0")}
                      </span>
                      <span
                        className="px-2 py-0.5 text-[10px]"
                        style={
                          isDone
                            ? { backgroundColor: t.badgeBg, color: t.badgeText }
                            : isLiveMatch
                            ? { border: `1px solid ${t.accentHex}`, color: t.accentHex }
                            : { border: `1px solid ${t.subStyle.borderColor}`, color: t.mutedColor }
                        }
                      >
                        {isDone ? "DONE" : isLiveMatch ? "NEXT / LIVE" : "UPCOMING"}
                      </span>
                    </div>
                    <h2
                      className="mt-3 text-[28px] font-[660] leading-none tracking-[-0.02em]"
                      style={{ color: t.panelStyle.color }}
                    >
                      {m.map}
                    </h2>
                    <p className="mt-3 font-mono text-[11px]" style={{ color: t.mutedColor }}>
                      {m.winnerName
                        ? `Winner: ${m.winnerName} [${m.winnerTag}] · ${m.winnerKills ?? 0}K`
                        : "Awaiting match result"}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}

      {/* 5. IN-MATCH TOP STATUS BUG */}
      {scene === "topbar" && (
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mx-auto w-full max-w-[960px] overflow-hidden border shadow-2xl backdrop-blur-md"
          style={panelFrameStyle}
        >
          {renderAccentRule(3)}
          <div className="grid grid-cols-12 items-center divide-x" style={{ borderColor: t.dividerColor }}>
            <div className="col-span-4 flex items-center gap-3 px-4 py-2.5" style={subFrameStyle}>
              <BrandLogo className="h-7 w-7" inverted={!t.isLight} />
              <div className="min-w-0">
                <p
                  className="font-mono text-[9px] uppercase tracking-[0.18em]"
                  style={{ color: t.accentHex }}
                >
                  {data.isLive ? "LIVE" : "MATCH"} · {activeMap}
                </p>
                <p className="truncate text-[13px] font-[660]" style={{ color: t.panelStyle.color }}>
                  {eventTitle}
                </p>
              </div>
            </div>
            <div className="col-span-2 px-3 py-2.5 text-center">
              <p className="font-mono text-[9px] uppercase" style={{ color: t.mutedColor }}>
                Match
              </p>
              <p className="font-mono text-[18px] font-medium leading-none tabular-nums">
                {String(data.activeMatchNumber).padStart(2, "0")}
              </p>
            </div>
            <div className="col-span-3 px-3 py-2.5 text-center">
              <p className="font-mono text-[9px] uppercase" style={{ color: t.mutedColor }}>
                Leader
              </p>
              <p className="truncate font-mono text-[13px] font-medium" style={{ color: t.accentHex }}>
                {topRow ? `${topRow.teamTag} · ${topRow.totalPts} PTS` : "—"}
              </p>
            </div>
            <div className="col-span-3 px-3 py-2.5 text-center">
              <p className="font-mono text-[9px] uppercase" style={{ color: t.mutedColor }}>
                Format / Teams
              </p>
              <p className="font-mono text-[13px] font-medium tabular-nums">
                {data.format || "SQUAD"} · {data.standings.length}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* 6. SIDE-RAIL LIVE TICKER */}
      {scene === "rail" && (
        <motion.div
          initial={{ x: 80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="ml-auto w-[370px] overflow-hidden border shadow-2xl backdrop-blur-md"
          style={panelFrameStyle}
        >
          {renderAccentRule(3)}
          <div className="flex items-center justify-between border-b px-4 py-3" style={subFrameStyle}>
            <div className="flex items-center gap-2.5">
              <span
                className="h-2 w-2 rounded-full animate-live-dot"
                style={{ backgroundColor: t.accentHex }}
              />
              <span className="text-[15px] font-[660]" style={{ color: t.panelStyle.color }}>
                Live Standings
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em]">
              M{String(data.activeMatchNumber).padStart(2, "0")}
            </span>
          </div>

          <div className="grid grid-cols-12 border-b px-3.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em]" style={subFrameStyle}>
            <span className="col-span-2">#</span>
            <span className="col-span-5">Team</span>
            <span className="col-span-2 text-center">K</span>
            <span className="col-span-3 text-right">PTS</span>
          </div>

          <div>
            {data.standings.slice(0, 12).map((row) => (
              <motion.div
                key={row.teamId}
                layout
                transition={{ type: "spring", stiffness: 450, damping: 38 }}
                className="grid grid-cols-12 items-center border-b px-3.5 py-2.5"
                style={{
                  borderColor: t.dividerColor,
                  backgroundColor: row.rank === 1 ? t.highlightBg : "transparent",
                }}
              >
                <span
                  className="col-span-2 font-mono text-[14px] font-medium tabular-nums"
                  style={{ color: row.rank === 1 ? t.accentHex : t.panelStyle.color }}
                >
                  {String(row.rank).padStart(2, "0")}
                </span>
                <div className="col-span-5 flex items-center gap-2 overflow-hidden">
                  <span className="h-4 w-1 shrink-0" style={{ backgroundColor: row.logoAccent }} />
                  <span className="truncate text-[13px] font-[660]">{row.teamTag}</span>
                </div>
                <span className="col-span-2 text-center font-mono text-[12px] tabular-nums" style={{ color: t.mutedColor }}>
                  {row.killPts}
                </span>
                <span className="col-span-3 text-right font-mono text-[17px] font-medium tabular-nums">
                  {row.totalPts}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* 7. LOWER-THIRD STRIP */}
      {scene === "lowerthird" && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-8 left-8 right-8"
        >
          <div className="overflow-hidden border shadow-2xl backdrop-blur-md" style={panelFrameStyle}>
            {renderAccentRule(3)}
            <div className="grid items-center md:grid-cols-12">
              <div className="flex items-center gap-3 border-r px-6 py-4 md:col-span-4" style={subFrameStyle}>
                <BrandLogo className="h-8 w-8" inverted={!t.isLight} />
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: t.accentHex }}>
                    [ MATCH {String(data.activeMatchNumber).padStart(2, "0")} · {data.isLive ? "LIVE" : "UPDATE"} ]
                  </p>
                  <p className="truncate text-[18px] font-[660]" style={{ color: t.panelStyle.color }}>
                    {eventTitle}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 md:col-span-8">
                {data.standings.slice(0, 3).map((row, idx) => (
                  <div
                    key={row.teamId}
                    className="flex items-center justify-between px-5 py-3.5"
                    style={idx > 0 ? { borderLeft: `1px solid ${t.dividerColor}` } : undefined}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <span className="font-mono text-[14px] font-medium" style={{ color: t.accentHex }}>
                        #{row.rank}
                      </span>
                      <span className="truncate text-[16px] font-[660]">{row.teamTag}</span>
                    </div>
                    <span className="font-mono text-[20px] font-medium tabular-nums">
                      {row.totalPts}
                      <span className="ml-1 text-[10px]" style={{ color: t.mutedColor }}>
                        PTS
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* 8. BOOYAH WINNER SPLASH */}
      {scene === "booyah" && (data.booyahBanner || topRow) && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`${fxLevel === "high" ? "gfx-3d-card gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : ""} w-full max-w-[980px] overflow-hidden border shadow-2xl`}
            style={panelFrameStyle}
          >
            <div
              className="flex items-center justify-between px-10 py-6"
              style={{ backgroundImage: t.headerBg, color: t.headerText }}
            >
              <div className="flex items-center gap-3 font-mono text-[13px] uppercase tracking-[0.26em]">
                <Trophy className="h-5 w-5" />
                {data.booyahBanner
                  ? `MATCH ${data.booyahBanner.matchNumber} BOOYAH!`
                  : "CURRENT LEADER"}
              </div>
              <span className="font-mono text-[12px] uppercase tracking-[0.2em]">
                {eventTitle}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-6 px-10 py-10">
              <div>
                <p className="font-mono text-[12px] uppercase tracking-[0.22em]" style={{ color: t.mutedColor }}>
                  [ WINNER ]
                </p>
                <h1 className="mt-2 text-[58px] font-[660] leading-none tracking-[-0.03em]">
                  {data.booyahBanner ? data.booyahBanner.teamName : topRow.teamName}
                </h1>
                <p className="mt-2 font-mono text-[16px] uppercase" style={{ color: t.accentHex }}>
                  [{data.booyahBanner ? data.booyahBanner.teamTag : topRow.teamTag}]
                </p>
              </div>
              <div className="border px-8 py-5 text-center" style={subFrameStyle}>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: t.mutedColor }}>
                  {data.booyahBanner ? "ELIMINATIONS" : "TOTAL POINTS"}
                </p>
                <p
                  className="mt-1 font-mono text-[56px] font-medium leading-none tabular-nums"
                  style={{ color: t.accentHex }}
                >
                  {data.booyahBanner ? data.booyahBanner.kills : topRow.totalPts}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* 9. TOP FRAGGERS / MVP LEADERS */}
      {scene === "mvp" && killLeaders[0] && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={`${fxLevel === "high" ? "gfx-3d-card gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : ""} w-full max-w-[1160px] overflow-hidden border shadow-2xl backdrop-blur-md`}
            style={panelFrameStyle}
          >
            <div
              className="flex items-center justify-between px-9 py-5"
              style={{ backgroundImage: t.headerBg, color: t.headerText }}
            >
              <span className="flex items-center gap-2 font-mono text-[13px] uppercase tracking-[0.26em]">
                <Flame className="h-5 w-5" /> TOP FRAGGERS &amp; MVP SQUAD
              </span>
              <span className="font-mono text-[12px] uppercase">{eventTitle}</span>
            </div>

            <div className="grid gap-6 p-8 lg:grid-cols-12">
              <div className="border p-7 lg:col-span-5" style={subFrameStyle}>
                <p className="font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color: t.accentHex }}>
                  [ #1 ELIMINATION LEADER ]
                </p>
                <h2 className="mt-2 text-[38px] font-[660] leading-none tracking-[-0.03em]" style={{ color: t.panelStyle.color }}>
                  {killLeaders[0].teamName}
                </h2>
                <p className="mt-1 font-mono text-[13px]" style={{ color: t.mutedColor }}>
                  [{killLeaders[0].teamTag}] · RANK #{killLeaders[0].rank}
                </p>
                <p
                  className="mt-6 font-mono text-[74px] font-medium leading-none tabular-nums"
                  style={{ color: t.accentHex }}
                >
                  {killLeaders[0].killPts}
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color: t.mutedColor }}>
                  TOTAL ELIMINATIONS
                </p>
              </div>

              <div className="space-y-3 lg:col-span-7">
                {killLeaders.slice(0, 4).map((row, idx) => (
                  <div
                    key={row.teamId}
                    className="flex items-center justify-between border px-5 py-4"
                    style={{
                      ...subFrameStyle,
                      backgroundColor: idx === 0 ? t.highlightBg : t.subStyle.backgroundColor,
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className="font-mono text-[22px] font-medium tabular-nums"
                        style={{ color: idx === 0 ? t.accentHex : t.mutedColor }}
                      >
                        0{idx + 1}
                      </span>
                      <div>
                        <p className="text-[18px] font-[660]" style={{ color: t.panelStyle.color }}>
                          {row.teamName}
                        </p>
                        <p className="font-mono text-[11px]" style={{ color: t.mutedColor }}>
                          [{row.teamTag}] · {row.booyahs} Booyah · {row.totalPts} PTS
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[28px] font-medium tabular-nums" style={{ color: t.panelStyle.color }}>
                      <Crosshair className="h-4 w-4" style={{ color: t.accentHex }} />
                      {row.killPts}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* 10. OVERALL 12-TEAM STANDINGS BOARD */}
      {scene === "standings" && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[1220px] overflow-hidden border shadow-2xl backdrop-blur-md"
            style={panelFrameStyle}
          >
            {renderAccentRule(4)}
            <div className="relative flex items-center justify-between border-b px-7 py-4" style={subFrameStyle}>
              <div className="flex items-center gap-4">
                <BrandLogo className="h-9 w-9" inverted={!t.isLight} />
                <div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em]">
                      <span
                        className="h-2 w-2 rounded-full animate-live-dot"
                        style={{ backgroundColor: t.accentHex }}
                      />
                      {data.isLive ? "ON AIR" : "STANDINGS"}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: t.mutedColor }}>
                      [ OVERALL POINTS TABLE ]
                    </span>
                  </div>
                  <h1 className="mt-1 text-[34px] font-[660] leading-none tracking-[-0.03em]" style={{ color: t.panelStyle.color }}>
                    {eventTitle}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: t.mutedColor }}>
                    [ MATCH ]
                  </p>
                  <p className="font-mono text-[32px] font-medium leading-none tabular-nums" style={{ color: t.accentHex }}>
                    {String(data.activeMatchNumber).padStart(2, "0")}
                  </p>
                </div>
                <div className="hidden opacity-80 sm:block">
                  <PixelMosaic variant={t.isLight ? "light" : "dark"} align="right" />
                </div>
              </div>
            </div>

            <div
              className="grid gap-px md:grid-cols-2"
              style={{ backgroundColor: t.panelStyle.borderColor }}
            >
              {[data.standings.slice(0, 6), data.standings.slice(6, 12)].map((col, ci) => (
                <div key={ci} style={{ backgroundColor: t.panelStyle.backgroundColor }}>
                  <div
                    className="grid grid-cols-12 border-b px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em]"
                    style={subFrameStyle}
                  >
                    <span className="col-span-2">Rank</span>
                    <span className="col-span-5">Squad</span>
                    <span className="col-span-1 text-center">W</span>
                    <span className="col-span-2 text-center">Kills</span>
                    <span className="col-span-2 text-right">Pts</span>
                  </div>
                  <div>
                    {col.map((row) => {
                      const share = Math.max(4, Math.round((row.totalPts / maxPts) * 100));
                      return (
                        <motion.div
                          key={row.teamId}
                          layout
                          transition={{ type: "spring", stiffness: 420, damping: 38 }}
                          className="relative grid grid-cols-12 items-center border-b px-5 py-2.5"
                          style={{
                            borderColor: t.dividerColor,
                            backgroundColor: row.rank === 1 ? t.highlightBg : "transparent",
                          }}
                        >
                          <div className="col-span-2 flex items-center gap-2">
                            <span
                              className="flex h-8 w-9 items-center justify-center border font-mono text-[15px] font-medium tabular-nums"
                              style={{
                                borderColor: row.rank === 1 ? t.accentHex : t.panelStyle.borderColor,
                                color: row.rank === 1 ? t.accentHex : t.panelStyle.color,
                              }}
                            >
                              {String(row.rank).padStart(2, "0")}
                            </span>
                            {row.deltaRank > 0 && <ArrowUp className="h-3.5 w-3.5" style={{ color: t.accentHex }} />}
                            {row.deltaRank < 0 && <ArrowDown className="h-3.5 w-3.5" style={{ color: t.accentSecondaryHex }} />}
                          </div>

                          <div className="col-span-5 flex items-center gap-3 overflow-hidden pr-2">
                            <span className="h-7 w-1.5 shrink-0" style={{ backgroundColor: row.logoAccent }} />
                            <div className="min-w-0">
                              <p className="truncate text-[16px] font-[660] leading-tight">
                                {row.teamName}
                              </p>
                              <div className="mt-1 h-[2px] w-24" style={{ backgroundColor: t.dividerColor }}>
                                <div
                                  className="h-full"
                                  style={{
                                    width: `${share}%`,
                                    backgroundImage: row.rank === 1 ? t.headerRule : "none",
                                    backgroundColor: row.rank === 1 ? undefined : t.accentHex,
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          <span className="col-span-1 text-center font-mono text-[13px] font-medium tabular-nums">
                            {row.booyahs > 0 ? (
                              <span
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px]"
                                style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                              >
                                {row.booyahs}
                              </span>
                            ) : (
                              <span style={{ color: t.mutedColor }}>-</span>
                            )}
                          </span>

                          <span className="col-span-2 text-center font-mono text-[15px] tabular-nums" style={{ color: t.mutedColor }}>
                            {row.killPts}
                          </span>

                          <span
                            className="col-span-2 text-right font-mono text-[24px] font-medium leading-none tabular-nums"
                            style={{ color: row.rank === 1 ? t.accentHex : t.panelStyle.color }}
                          >
                            {row.totalPts}
                          </span>
                        </motion.div>
                      );
                    })}
                    {col.length === 0 && (
                      <div className="px-5 py-10 text-center font-mono text-[12px] uppercase" style={{ color: t.mutedColor }}>
                        Waiting for squads
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t px-8 py-3 font-mono text-[10px] uppercase tracking-[0.18em]" style={subFrameStyle}>
              <span>TIEBREAK: TOTAL PTS → BOOYAHS → ELIMS → LAST PLACE</span>
              <span>FFWS SCORING · 1ST = 12 PTS · 1 KILL = 1 PT</span>
            </div>
          </motion.div>
        </div>
      )}

      {/* 11. CHAMPION RUSH TRACKER */}
      {scene === "champion_rush" && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={`${fxLevel === "high" ? "gfx-3d-card gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : ""} w-full max-w-[1320px] overflow-hidden border shadow-2xl backdrop-blur-md`}
            style={panelFrameStyle}
          >
            {renderAccentRule(4)}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b px-8 py-5" style={subFrameStyle}>
              <div>
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color: t.accentHex }}>
                  <Zap className="h-4 w-4" /> CHAMPION RUSH · MATCH POINT FORMAT
                </p>
                <h1 className="mt-1 text-[32px] font-[660] leading-none tracking-[-0.03em]" style={{ color: t.panelStyle.color }}>
                  {eventTitle}
                </h1>
              </div>
              <div className="border px-5 py-2.5 text-center" style={{ borderColor: t.cutlineBorder }}>
                <p className="font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: t.mutedColor }}>
                  TARGET PTS
                </p>
                <p className="font-mono text-[28px] font-medium leading-none tabular-nums" style={{ color: t.cutlineText }}>
                  {rushTarget}
                </p>
              </div>
            </div>

            <div className="grid gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.standings.slice(0, 12).map((row) => {
                const matchPoint = row.totalPts >= rushTarget;
                const pct = Math.min(100, Math.round((row.totalPts / Math.max(1, rushTarget)) * 100));
                const needed = Math.max(0, rushTarget - row.totalPts);
                return (
                  <div
                    key={row.teamId}
                    className="border p-4"
                    style={{
                      backgroundColor: matchPoint ? t.highlightBg : t.subStyle.backgroundColor,
                      borderColor: matchPoint ? t.cutlineBorder : t.subStyle.borderColor,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px]" style={{ color: t.mutedColor }}>
                        #{String(row.rank).padStart(2, "0")} · [{row.teamTag}]
                      </span>
                      {matchPoint ? (
                        <span
                          className="px-2 py-0.5 font-mono text-[10px] font-medium uppercase"
                          style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                        >
                          MATCH POINT
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] uppercase" style={{ color: t.mutedColor }}>
                          -{needed} TO RUSH
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <p className="truncate text-[17px] font-[660]" style={{ color: t.panelStyle.color }}>
                        {row.teamName}
                      </p>
                      <p
                        className="font-mono text-[26px] font-medium leading-none tabular-nums"
                        style={{ color: matchPoint ? t.cutlineText : t.panelStyle.color }}
                      >
                        {row.totalPts}
                      </p>
                    </div>
                    <div className="mt-3 h-1.5 w-full" style={{ backgroundColor: t.dividerColor }}>
                      <div
                        className="h-full"
                        style={{
                          width: `${pct}%`,
                          backgroundImage: matchPoint ? t.headerRule : "none",
                          backgroundColor: matchPoint ? undefined : t.accentHex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}

      {/* 12. INTERMISSION / BRB */}
      {scene === "break" && (
        <div className="flex h-full w-full items-center justify-center">
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className={`${fxLevel === "high" ? "gfx-3d-card gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : ""} w-full max-w-[1160px] overflow-hidden border shadow-2xl backdrop-blur-md`}
            style={panelFrameStyle}
          >
            {renderAccentRule(5)}
            <div className="p-10 text-center">
              <p className="font-mono text-[12px] uppercase tracking-[0.26em]" style={{ color: t.accentHex }}>
                [ INTERMISSION · BACK SHORTLY ]
              </p>
              <h1 className="mt-3 text-[52px] font-[660] leading-none tracking-[-0.03em]">
                {eventTitle}
              </h1>
              <p
                className="mt-6 font-mono text-[60px] font-medium leading-none tabular-nums"
                style={{ color: t.accentHex }}
              >
                {mm}:{ss}
              </p>
              <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.2em]" style={{ color: t.mutedColor }}>
                NEXT UP: MATCH {String(data.activeMatchNumber).padStart(2, "0")} · {activeMap}
              </p>
            </div>
            <div className="grid gap-px border-t md:grid-cols-3" style={{ backgroundColor: t.dividerColor, borderColor: t.dividerColor }}>
              {data.standings.slice(0, 3).map((row) => (
                <div key={row.teamId} className="flex items-center justify-between px-6 py-4" style={subFrameStyle}>
                  <span className="font-mono text-[13px]" style={{ color: t.panelStyle.color }}>
                    #{row.rank} {row.teamName}
                  </span>
                  <span className="font-mono text-[20px] font-medium tabular-nums" style={{ color: t.accentHex }}>
                    {row.totalPts}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Auto-firing Booyah Toast on standings/rail/topbar scenes */}
      <AnimatePresence>
        {(scene === "standings" || scene === "rail" || scene === "topbar") && data.booyahBanner && (
          <motion.div
            key={data.booyahBanner.triggeredAt}
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2"
          >
            <div className="flex overflow-hidden border shadow-2xl" style={panelFrameStyle}>
              <div
                className="flex items-center justify-center px-6"
                style={{ backgroundImage: t.headerBg, color: t.headerText }}
              >
                <Trophy className="h-8 w-8" />
              </div>
              <div className="px-8 py-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.26em]" style={{ color: t.accentHex }}>
                  [ MATCH {data.booyahBanner.matchNumber} BOOYAH ]
                </p>
                <p className="mt-0.5 text-[40px] font-[660] leading-none tracking-[-0.03em]">
                  {data.booyahBanner.teamName}
                </p>
              </div>
              <div
                className="flex flex-col items-center justify-center border-l px-7"
                style={subFrameStyle}
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]">ELIMS</span>
                <span className="font-mono text-[28px] font-medium tabular-nums" style={{ color: t.accentHex }}>
                  {data.booyahBanner.kills}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
