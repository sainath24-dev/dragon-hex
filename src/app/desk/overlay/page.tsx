"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Crosshair, Flame, Swords, Trophy } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { BroadcastFxLayer, type BroadcastFxLevel } from "@/components/broadcast-fx-layer";
import { PixelMosaic } from "@/components/pixel-mosaic";
import { resolveBroadcastTheme, type BroadcastThemeSpec } from "@/lib/broadcast-config";
import type { DeskData } from "@/lib/garena-stats";

/**
 * Official LAN-grade transparent OBS Studio / vMix broadcast overlay for Garena Match Stats.
 * Supports:
 *   ?view=overall|current|h2h|booyah|booyah_mvp
 *   &theme=dark|light|ffws_fire|ffws_gold|ffic_cyber|booyah_emerald
 */
export default function DeskOverlayPage() {
  const [view, setView] = useState("overall");
  const [themeSpec, setThemeSpec] = useState<BroadcastThemeSpec>(() => resolveBroadcastTheme("dark"));
  const [fxLevel, setFxLevel] = useState<BroadcastFxLevel>("high");
  const [useStageBg, setUseStageBg] = useState(true);
  const [data, setData] = useState<
    (DeskData & { overlays?: Record<string, boolean>; replay?: Record<string, number> }) | null
  >(null);
  const [error, setError] = useState("");

  useEffect(() => {
    document.body.classList.add("obs-overlay-mode");
    const params = new URLSearchParams(window.location.search);
    setView(params.get("view") || "overall");
    setThemeSpec(resolveBroadcastTheme(params.get("theme")));
    const rawFx = params.get("fx");
    if (rawFx === "off" || rawFx === "low" || rawFx === "high") setFxLevel(rawFx);
    if (params.get("bg") === "0") setUseStageBg(false);

    const apiQs = new URLSearchParams({
      overlay_token: params.get("token") || "",
      ids: params.get("ids") || "",
      selected: params.get("match") || "all",
      threshold: params.get("threshold") || "110",
      org: params.get("org") || "",
      title: params.get("title") || "",
    });

    const load = async () => {
      try {
        const res = await fetch(`/api/desk?${apiQs.toString()}`, { cache: "no-store" });
        if (!res.ok) {
          setError(
            res.status === 401
              ? "Overlay token expired. Copy a fresh URL from Admin → Data Desk."
              : "Match stats unavailable."
          );
          return;
        }
        const json = (await res.json()) as DeskData;
        setData(json);
        setError("");
      } catch {
        // Keep last valid frame on air
      }
    };

    load();
    const id = window.setInterval(load, 5000);
    return () => {
      window.clearInterval(id);
      document.body.classList.remove("obs-overlay-mode");
    };
  }, []);

  if (error && !data) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-transparent p-8 font-mono text-xs text-[#fcfbfc]">
        <span className="border border-[#e53c97] bg-[#18171d] px-5 py-3">{error}</span>
      </div>
    );
  }
  if (!data) return null;
  if (data.overlays && data.overlays[view] === false) return null;

  const t = themeSpec;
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

  const animKey = `${view}-${data.replay?.[view] || 0}`;
  const boardRows = view === "current" ? data.current : data.standings;
  const maxPts = Math.max(1, ...boardRows.map((r) => r.total_points));

  return (
    <div
      key={animKey}
      className="gfx-3d-stage pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden bg-transparent p-8"
    >
      {useStageBg && (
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
      {/* OVERALL / CURRENT MATCH STANDINGS */}
      {(view === "overall" || view === "current") && (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className={`${fxLevel === "high" ? "gfx-3d-card gfx-sheen-layer" : fxLevel === "low" ? "gfx-sheen-layer" : ""} relative z-10 w-full max-w-[1320px] overflow-hidden border shadow-2xl backdrop-blur-md`}
          style={{
            ...panelFrameStyle,
            boxShadow: `0 24px 80px rgba(0,0,0,0.6), 0 0 42px ${t.accentHex}33`,
          }}
        >
          <div style={{ height: 4, width: "100%", backgroundImage: t.headerRule }} />
          <div
            className="flex items-center justify-between border-b px-8 py-5"
            style={subFrameStyle}
          >
            <div className="flex items-center gap-4">
              <BrandLogo className="h-9 w-9" inverted={!t.isLight} />
              <div>
                <p
                  className="font-mono text-[11px] uppercase tracking-[0.22em]"
                  style={{ color: t.mutedColor }}
                >
                  [ {data.organizer || "OFFICIAL BROADCAST"} ·{" "}
                  {view === "current" ? "CURRENT MATCH" : "OVERALL STANDINGS"} ]
                </p>
                <h1
                  className="mt-1 text-[34px] font-[660] leading-none tracking-[-0.03em]"
                  style={{ color: t.panelStyle.color }}
                >
                  {data.title}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p
                  className="font-mono text-[10px] uppercase tracking-[0.2em]"
                  style={{ color: t.mutedColor }}
                >
                  [ RUSH TARGET ]
                </p>
                <p
                  className="font-mono text-[28px] font-medium leading-none tabular-nums"
                  style={{ color: t.accentHex }}
                >
                  {data.threshold}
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
            {[boardRows.slice(0, 6), boardRows.slice(6, 12)].map((col, ci) => (
              <div key={ci} style={{ backgroundColor: t.panelStyle.backgroundColor }}>
                <div
                  className="grid grid-cols-12 border-b px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em]"
                  style={subFrameStyle}
                >
                  <span className="col-span-2">Rank</span>
                  <span className="col-span-5">Team</span>
                  <span className="col-span-1 text-center">W</span>
                  <span className="col-span-2 text-center">ELM</span>
                  <span className="col-span-2 text-right">PTS</span>
                </div>
                <div>
                  {col.map((row) => {
                    const share = Math.max(4, Math.round((row.total_points / maxPts) * 100));
                    return (
                      <div
                        key={row.key}
                        className="grid grid-cols-12 items-center border-b px-5 py-3.5"
                        style={{
                          borderColor: t.dividerColor,
                          backgroundColor: row.position === 1 ? t.highlightBg : "transparent",
                        }}
                      >
                        <span
                          className="col-span-2 flex h-8 w-9 items-center justify-center border font-mono text-[14px] font-medium tabular-nums"
                          style={{
                            borderColor:
                              row.position === 1 ? t.accentHex : t.panelStyle.borderColor,
                            color: row.position === 1 ? t.accentHex : t.panelStyle.color,
                          }}
                        >
                          {String(row.position).padStart(2, "0")}
                        </span>
                        <div className="col-span-5 overflow-hidden pr-2">
                          <p className="truncate text-[16px] font-[660] leading-tight">
                            {row.team_name}
                          </p>
                          <div
                            className="mt-1 h-[2px] w-24"
                            style={{ backgroundColor: t.dividerColor }}
                          >
                            <div
                              className="h-full"
                              style={{
                                width: `${share}%`,
                                backgroundImage: row.position === 1 ? t.headerRule : "none",
                                backgroundColor: row.position === 1 ? undefined : t.accentHex,
                              }}
                            />
                          </div>
                        </div>
                        <span className="col-span-1 text-center font-mono text-[13px]">
                          {row.wins > 0 ? (
                            <span
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium"
                              style={{ backgroundColor: t.badgeBg, color: t.badgeText }}
                            >
                              {row.wins}
                            </span>
                          ) : (
                            <span style={{ color: t.mutedColor }}>-</span>
                          )}
                        </span>
                        <span
                          className="col-span-2 text-center font-mono text-[15px] tabular-nums"
                          style={{ color: t.mutedColor }}
                        >
                          {row.eliminations}
                        </span>
                        <span
                          className="col-span-2 text-right font-mono text-[24px] font-medium leading-none tabular-nums"
                          style={{
                            color: row.position === 1 ? t.accentHex : t.panelStyle.color,
                          }}
                        >
                          {row.total_points}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* HEAD TO HEAD FACEOFF GFX */}
      {view === "h2h" && data.h2h && (
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full max-w-[1080px] space-y-5"
        >
          <div
            className="flex items-center justify-center gap-3 border px-6 py-3 font-mono text-[12px] uppercase tracking-[0.28em]"
            style={subFrameStyle}
          >
            <Swords className="h-4 w-4" style={{ color: t.accentHex }} />
            HEAD TO HEAD · ELIMINATION LEADERS
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {data.h2h.teams.map((tm, i) => (
              <div
                key={tm.team_name}
                className="overflow-hidden border shadow-2xl"
                style={panelFrameStyle}
              >
                <div style={{ height: 4, width: "100%", backgroundImage: t.headerRule }} />
                <div className="p-8 text-center">
                  <p
                    className="font-mono text-[12px] uppercase tracking-[0.22em]"
                    style={{ color: t.mutedColor }}
                  >
                    [ CONTENDER 0{i + 1} ]
                  </p>
                  <h2 className="mt-2 text-[42px] font-[660] leading-none tracking-[-0.03em]">
                    {tm.team_name}
                  </h2>
                  <p
                    className="mt-4 font-mono text-[76px] font-medium leading-none tabular-nums"
                    style={{ color: i === 0 ? t.accentHex : t.panelStyle.color }}
                  >
                    {tm.eliminations}
                  </p>
                  <p
                    className="mt-1 font-mono text-[11px] uppercase tracking-[0.22em]"
                    style={{ color: t.mutedColor }}
                  >
                    ELIMINATIONS
                  </p>
                  <div
                    className="mt-6 grid grid-cols-2 gap-px border"
                    style={{
                      borderColor: t.panelStyle.borderColor,
                      backgroundColor: t.panelStyle.borderColor,
                    }}
                  >
                    <div className="p-3" style={subFrameStyle}>
                      <p className="font-mono text-[10px] uppercase">Rank</p>
                      <p
                        className="font-mono text-[20px] font-medium"
                        style={{ color: t.panelStyle.color }}
                      >
                        #{tm.overall.position}
                      </p>
                    </div>
                    <div className="p-3" style={subFrameStyle}>
                      <p className="font-mono text-[10px] uppercase">Booyahs</p>
                      <p
                        className="font-mono text-[20px] font-medium"
                        style={{ color: t.panelStyle.color }}
                      >
                        {tm.overall.wins}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* BOOYAH SQUAD WINNER GFX */}
      {view === "booyah" && data.booyah?.winner && (
        <motion.div
          initial={{ y: 36, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="w-full max-w-[1040px] overflow-hidden border shadow-2xl"
          style={panelFrameStyle}
        >
          <div
            className="flex items-center justify-between px-9 py-5"
            style={{ backgroundImage: t.headerBg, color: t.headerText }}
          >
            <p className="flex items-center gap-2 font-mono text-[13px] uppercase tracking-[0.26em]">
              <Trophy className="h-5 w-5" /> BOOYAH SQUAD
            </p>
            <span className="font-mono text-[12px] uppercase tracking-[0.2em]">{data.title}</span>
          </div>
          <div className="p-9">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div>
                <p
                  className="font-mono text-[11px] uppercase tracking-[0.22em]"
                  style={{ color: t.mutedColor }}
                >
                  [ MATCH WINNER ]
                </p>
                <h1 className="mt-1 text-[58px] font-[660] leading-none tracking-[-0.03em]">
                  {data.booyah.winner.team_name}
                </h1>
              </div>
              <div className="border px-7 py-4 text-right" style={subFrameStyle}>
                <p
                  className="font-mono text-[56px] font-medium leading-none tabular-nums"
                  style={{ color: t.accentHex }}
                >
                  {data.booyah.winner.total_points}
                </p>
                <p
                  className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em]"
                  style={{ color: t.mutedColor }}
                >
                  TOTAL PTS
                </p>
              </div>
            </div>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {data.booyah.winner.players.map((p) => (
                <div key={p.id} className="border p-4" style={subFrameStyle}>
                  <p
                    className="truncate text-[15px] font-[660]"
                    style={{ color: t.panelStyle.color }}
                  >
                    {p.player_name}
                  </p>
                  <p
                    className="mt-1.5 flex items-center gap-2 font-mono text-[12px]"
                    style={{ color: t.mutedColor }}
                  >
                    <Crosshair className="h-3.5 w-3.5" style={{ color: t.accentHex }} />
                    {p.kills}K · {p.damage} DMG
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* BOOYAH MVP CARD GFX */}
      {view === "booyah_mvp" && data.booyah?.fraggers[0] && (
        <motion.div
          initial={{ y: 36, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="w-full max-w-[840px] overflow-hidden border shadow-2xl"
          style={panelFrameStyle}
        >
          <div
            className="flex items-center justify-between px-9 py-5"
            style={{ backgroundImage: t.headerBg, color: t.headerText }}
          >
            <p className="flex items-center gap-2 font-mono text-[13px] uppercase tracking-[0.26em]">
              <Flame className="h-5 w-5" /> BOOYAH MVP
            </p>
            <span className="font-mono text-[12px] uppercase tracking-[0.2em]">
              {data.booyah.fraggers[0].team_name}
            </span>
          </div>
          <div className="p-9">
            <h1 className="text-[58px] font-[660] leading-none tracking-[-0.03em]">
              {data.booyah.fraggers[0].player_name}
            </h1>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "ELIMS", value: data.booyah.fraggers[0].kills, highlight: true },
                { label: "DAMAGE", value: data.booyah.fraggers[0].damage, highlight: false },
                { label: "HEADSHOTS", value: data.booyah.fraggers[0].headshots, highlight: false },
                {
                  label: "KILL SHARE",
                  value: `${data.booyah.fraggers[0].kill_share}%`,
                  highlight: false,
                },
              ].map((stat) => (
                <div key={stat.label} className="border p-4" style={subFrameStyle}>
                  <span
                    className="block font-mono text-[10px] uppercase tracking-[0.16em]"
                    style={{ color: t.mutedColor }}
                  >
                    {stat.label}
                  </span>
                  <strong
                    className="mt-1 block font-mono text-[32px] font-medium leading-none tabular-nums"
                    style={{ color: stat.highlight ? t.accentHex : t.panelStyle.color }}
                  >
                    {stat.value}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
