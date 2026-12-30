"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Copy, ExternalLink, Tv } from "lucide-react";
import { useAuth } from "./providers";
import {
  BROADCAST_SCENES,
  BROADCAST_THEMES,
  type BroadcastSceneKey,
  type BroadcastThemeKey,
} from "@/lib/broadcast-config";
import type { Tournament } from "@/lib/types";

const GROUPS = ["PRE-SHOW", "IN-MATCH", "POST-MATCH", "FINALS", "BREAK"] as const;
const VIRTUAL_W = 1280;
const VIRTUAL_H = 720;

export function AdminOverlayStudio({
  tournaments,
  selectedSlug,
  onSelectSlug,
}: {
  tournaments: Tournament[];
  selectedSlug: string;
  onSelectSlug: (slug: string) => void;
}) {
  const { pushToast } = useAuth();
  const [scene, setScene] = useState<BroadcastSceneKey>("standings");
  const [theme, setTheme] = useState<BroadcastThemeKey>("ffws_fire");
  const [fx, setFx] = useState<"high" | "low" | "off">("high");
  const [showBg, setShowBg] = useState<"1" | "0">("1");
  const [groupFilter, setGroupFilter] = useState<(typeof GROUPS)[number] | "ALL">("ALL");
  const [mins, setMins] = useState(5);
  const [rushTarget, setRushTarget] = useState(80);
  const [prizeOverride, setPrizeOverride] = useState("");
  const [casters, setCasters] = useState("Caster 01, Analyst 02");
  const previewBoxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    const el = previewBoxRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / VIRTUAL_W);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tournaments.length]);

  const activeSlug = selectedSlug || tournaments[0]?.slug || "";
  const activeSceneMeta = BROADCAST_SCENES.find((s) => s.key === scene) ?? BROADCAST_SCENES[0];
  const activeThemeMeta = BROADCAST_THEMES.find((th) => th.key === theme) ?? BROADCAST_THEMES[0];

  const queryParams = new URLSearchParams({ scene, theme, fx, bg: showBg });
  if (activeSceneMeta.extraParam === "mins") queryParams.set("mins", String(mins));
  if (activeSceneMeta.extraParam === "target") queryParams.set("target", String(rushTarget));
  if (activeSceneMeta.extraParam === "prize" && prizeOverride.trim()) {
    queryParams.set("prize", String(Math.max(0, Number(prizeOverride) || 0)));
  }
  if (activeSceneMeta.extraParam === "casters" && casters.trim()) {
    queryParams.set("casters", casters.trim());
  }

  const overlayPath = activeSlug
    ? `/live/${encodeURIComponent(activeSlug)}/overlay?${queryParams.toString()}`
    : "";

  const visibleScenes =
    groupFilter === "ALL"
      ? BROADCAST_SCENES
      : BROADCAST_SCENES.filter((s) => s.group === groupFilter);

  const copyUrl = (path: string, label: string) => {
    const full = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(full);
    pushToast({
      tone: "success",
      title: `${label} copied`,
      detail: "Paste into OBS as a 1920×1080 Browser Source.",
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[22px] font-[660] tracking-[-0.02em] text-[#fcfbfc]">
            OBS Overlays
          </h2>
          <p className="mt-0.5 text-[13px] text-[#a2a1a6]">
            {BROADCAST_SCENES.length} scenes · {BROADCAST_THEMES.length} themes · Transparent 16:9 Browser Source
          </p>
        </div>

        {tournaments.length > 0 && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                copyUrl(overlayPath, `${activeSceneMeta.label} (${activeThemeMeta.label})`)
              }
              className="btn-primary-inverse !h-[40px] flex-1 !px-4 !text-[13px] sm:flex-none"
            >
              <Copy className="h-3.5 w-3.5" /> Copy URL
            </button>
            <Link
              href={overlayPath}
              target="_blank"
              className="btn-outline-dark !h-[40px] flex-1 !px-4 !text-[13px] sm:flex-none"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open
            </Link>
          </div>
        )}
      </div>

      {tournaments.length === 0 ? (
        <div className="border border-[#45424d] bg-[#24232a] p-10 text-center text-[14px] text-[#a2a1a6]">
          Create a tournament first to preview and copy OBS overlays.
        </div>
      ) : (
        <>
          {/* Compact Controls */}
          <div className="space-y-4 border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
            <div className="grid gap-4 md:grid-cols-12 md:items-end">
              <div className="md:col-span-4">
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                  Tournament
                </label>
                <select
                  value={activeSlug}
                  onChange={(e) => onSelectSlug(e.target.value)}
                  className="h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[13px] text-[#fcfbfc]"
                >
                  {tournaments.map((t) => (
                    <option key={t.id} value={t.slug}>
                      {t.title} ({t.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                  3D &amp; FX
                </label>
                <div className="flex gap-1.5">
                  <select
                    value={fx}
                    onChange={(e) => setFx(e.target.value as "high" | "low" | "off")}
                    className="h-[42px] min-w-0 flex-1 rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 font-mono text-[10px] uppercase text-[#fcfbfc]"
                  >
                    <option value="high">High FX</option>
                    <option value="low">Subtle</option>
                    <option value="off">Off</option>
                  </select>
                  <select
                    value={showBg}
                    onChange={(e) => setShowBg(e.target.value as "1" | "0")}
                    aria-label="Overlay background"
                    className="h-[42px] min-w-0 flex-1 rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 font-mono text-[10px] uppercase text-[#fcfbfc]"
                  >
                    <option value="1">Stage</option>
                    <option value="0">Alpha</option>
                  </select>
                </div>
              </div>

              <div className="min-w-0 md:col-span-6">
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                  Theme ({BROADCAST_THEMES.length})
                </label>
                <div className="grid max-h-[168px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-4">
                  {BROADCAST_THEMES.map((th) => {
                    const active = theme === th.key;
                    return (
                      <button
                        key={th.key}
                        type="button"
                        onClick={() => setTheme(th.key)}
                        title={`${th.label} (${th.tag})`}
                        className={`flex min-w-0 flex-col items-start gap-1 rounded-[4px] border px-2 py-1.5 text-left transition ${
                          active
                            ? "border-[#fcfbfc] bg-[#3a3a3f]"
                            : "border-[#45424d] bg-[#18171d] hover:border-[#fcfbfc]/50"
                        }`}
                      >
                        <span
                          className="block h-[4px] w-full"
                          style={{ backgroundImage: th.swatch }}
                        />
                        <span className="w-full truncate text-[10px] font-[600] text-[#fcfbfc]">
                          {th.label
                            .replace("DragonHex ", "")
                            .replace("FFWS Championship ", "Ch. ")
                            .replace("FFWS ", "")
                            .replace("FFIC / SEA ", "")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* True Scaled 16:9 Live Preview (never clips on phone/tablet/laptop!) */}
          <div className="overflow-hidden border border-[#45424d] bg-[#24232a]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#45424d] px-4 py-2.5">
              <span className="inline-flex min-w-0 items-center gap-2 font-mono text-[11px] uppercase text-[#fcfbfc]">
                <Tv className="h-3.5 w-3.5 shrink-0 text-[#fc6d26]" />
                <span className="truncate">
                  {activeSceneMeta.label} · {activeThemeMeta.label}
                </span>
              </span>
              <span className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                Scaled 16:9 Preview ({Math.round(scale * 100)}%)
              </span>
            </div>

            <div
              ref={previewBoxRef}
              className="relative aspect-video w-full overflow-hidden bg-[#0e0d12]"
              style={{
                backgroundImage:
                  "linear-gradient(45deg, #1b1a22 25%, transparent 25%), linear-gradient(-45deg, #1b1a22 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1a22 75%), linear-gradient(-45deg, transparent 75%, #1b1a22 75%)",
                backgroundSize: "24px 24px",
                backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0",
              }}
            >
              <iframe
                key={overlayPath}
                src={overlayPath}
                title="OBS Overlay Live Preview"
                style={{
                  width: VIRTUAL_W,
                  height: VIRTUAL_H,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
                className="pointer-events-none absolute left-0 top-0 border-0"
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#45424d] bg-[#18171d] px-4 py-2">
              <p className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#a2a1a6]">
                {overlayPath}
              </p>
              <button
                type="button"
                onClick={() => copyUrl(overlayPath, activeSceneMeta.label)}
                className="shrink-0 font-mono text-[10px] uppercase text-[#fcdfd2] hover:underline"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Scene Picker */}
          <div className="space-y-3 border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-mono text-[11px] uppercase text-[#a2a1a6]">
                Scenes ({visibleScenes.length}/{BROADCAST_SCENES.length})
              </span>
              <div className="flex max-w-full flex-nowrap gap-1 overflow-x-auto pb-1">
                {(["ALL", ...GROUPS] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroupFilter(g)}
                    className={`shrink-0 whitespace-nowrap rounded-[4px] px-2.5 py-1.5 font-mono text-[10px] uppercase transition ${
                      groupFilter === g
                        ? "bg-[#fcfbfc] text-[#18171d]"
                        : "border border-[#45424d] bg-[#18171d] text-[#a2a1a6] hover:text-[#fcfbfc]"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleScenes.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setScene(s.key)}
                  className={`rounded-[4px] border p-3 text-left transition ${
                    scene === s.key
                      ? "border-[#fcfbfc] bg-[#3a3a3f]"
                      : "border-[#45424d] bg-[#18171d] hover:border-[#fcfbfc]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-[660] text-[#fcfbfc]">
                      {s.label}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] uppercase text-[#fcdfd2]">
                      {s.group}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {activeSceneMeta.extraParam === "mins" && (
              <div className="border-t border-[#45424d] pt-3 sm:max-w-[240px]">
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#a2a1a6]">
                  Countdown minutes (1–120)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={mins}
                  onChange={(e) =>
                    setMins(Math.max(1, Math.min(120, Number(e.target.value) || 5)))
                  }
                  className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 font-mono text-[13px] text-[#fcfbfc]"
                />
              </div>
            )}

            {activeSceneMeta.extraParam === "target" && (
              <div className="border-t border-[#45424d] pt-3 sm:max-w-[240px]">
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#a2a1a6]">
                  Champion Rush Target Points
                </label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={rushTarget}
                  onChange={(e) =>
                    setRushTarget(Math.max(10, Math.min(500, Number(e.target.value) || 80)))
                  }
                  className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 font-mono text-[13px] text-[#fcfbfc]"
                />
              </div>
            )}

            {activeSceneMeta.extraParam === "prize" && (
              <div className="border-t border-[#45424d] pt-3 sm:max-w-[260px]">
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#a2a1a6]">
                  Total Prize Pool INR (optional override)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={prizeOverride}
                  onChange={(e) => setPrizeOverride(e.target.value)}
                  placeholder="Uses tournament prize pool"
                  className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 font-mono text-[13px] text-[#fcfbfc]"
                />
              </div>
            )}

            {activeSceneMeta.extraParam === "casters" && (
              <div className="border-t border-[#45424d] pt-3 sm:max-w-md">
                <label className="mb-1 block font-mono text-[10px] uppercase text-[#a2a1a6]">
                  Talent Names (comma separated)
                </label>
                <input
                  type="text"
                  value={casters}
                  onChange={(e) => setCasters(e.target.value)}
                  placeholder="Caster 01, Analyst 02"
                  className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[13px] text-[#fcfbfc]"
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
