"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Download,
  ExternalLink,
  ImageDown,
  RefreshCw,
  ShieldAlert,
  Swords,
  Tv,
  Zap,
} from "lucide-react";
import { BooyahDeskPanel } from "@/components/booyah-desk-panel";
import { useAuth } from "@/components/providers";
import { BROADCAST_THEMES, type BroadcastThemeKey } from "@/lib/broadcast-config";
import { apiFetch } from "@/lib/client-api";
import type { DeskData } from "@/lib/garena-stats";

type DeskTab = "overall" | "results" | "current" | "mvp" | "h2h" | "booyah" | "overlays" | "settings";

export default function BroadcastDeskPage() {
  const { user, loading, pushToast } = useAuth();
  const [tab, setTab] = useState<DeskTab>("overall");
  const [idsInput, setIdsInput] = useState("");
  const [selectedMatch, setSelectedMatch] = useState("all");
  const [title, setTitle] = useState("Match Results Desk");
  const [organizer, setOrganizer] = useState("DRAGONHEX ESPORTS");
  const [threshold, setThreshold] = useState(110);
  const [desk, setDesk] = useState<DeskData | null>(null);
  const [fetching, setFetching] = useState(false);
  const [mvpMode, setMvpMode] = useState<"overall" | "current">("overall");
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [syncSlug, setSyncSlug] = useState("");
  const [overlayTheme, setOverlayTheme] = useState<BroadcastThemeKey>("dark");
  const [tournaments, setTournaments] = useState<{ slug: string; title: string }[]>([]);

  const isStaff =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "SCORER";

  const parseIds = () =>
    idsInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter((s) => /^\d{10,25}$/.test(s));

  const fetchDesk = async (overrideMatch?: string) => {
    const clean = parseIds();
    if (clean.length === 0) {
      pushToast({ tone: "error", title: "Enter at least one numeric Match ID (10–25 digits)" });
      return;
    }
    setFetching(true);
    const sel = overrideMatch ?? selectedMatch;
    const qs = new URLSearchParams({
      ids: clean.join(","),
      selected: sel,
      title,
      org: organizer,
      threshold: String(threshold),
    });
    const res = await apiFetch<DeskData>(`/api/desk?${qs.toString()}`);
    setFetching(false);

    if (!res.ok) {
      pushToast({ tone: "error", title: "Garena fetch failed", detail: res.data.error });
      return;
    }
    setDesk(res.data);
    pushToast({
      tone: "success",
      title: `Synced ${res.data.matches.length} Live Match(es)`,
      detail: `${res.data.overall.length} squads & ${res.data.mvp.length} players loaded.`,
    });
  };

  useEffect(() => {
    if (!loading && isStaff) {
      const qs = new URLSearchParams(window.location.search);
      const qIds = qs.get("ids");
      if (qIds) {
        setIdsInput(qIds.split(",").join("\n"));
      }
      apiFetch<{ tournaments: { slug: string; title: string }[] }>("/api/tournaments").then((r) => {
        if (r.ok && r.data.tournaments.length > 0) {
          setTournaments(r.data.tournaments);
          setSyncSlug(r.data.tournaments[0].slug);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isStaff]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-120px)] bg-[#18171d]">
        <div className="mx-auto max-w-[1170px] px-4 py-20 font-mono text-[13px] text-[#c4cbe0]">
          Loading data desk...
        </div>
      </div>
    );
  }

  if (!user || !isStaff) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#fc6d26]" />
        <h1 className="type-h2 mt-4 text-[#18171d]">Operator login required</h1>
        <p className="mt-3 text-[15px] text-[#74717a]">
          The Broadcast Data Desk is restricted to staff operators.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  const copyOverlayUrl = (view: string) => {
    if (!desk) return;
    const url = `${window.location.origin}/desk/overlay?view=${view}&theme=${overlayTheme}&${desk.linkQuery}`;
    navigator.clipboard?.writeText(url);
    pushToast({ tone: "success", title: `${view.toUpperCase()} (${overlayTheme}) URL copied` });
  };

  const downloadCsv = (type: string) => {
    if (!desk) return;
    const qs = new URLSearchParams({
      type,
      ids: desk.matches.map((m) => m.id).join(","),
      selected: desk.selectedMatchId || "all",
      title,
      org: organizer,
      threshold: String(threshold),
    });
    window.location.href = `/api/desk/export?${qs.toString()}`;
  };

  const downloadPosterPng = async () => {
    if (!desk) return;
    const W = 1725;
    const H = 2156;
    const ROWS = [604, 716, 825, 939, 1055, 1169, 1283, 1399, 1516, 1630, 1743, 1856];
    const COLS: [keyof DeskData["standings"][number], number][] = [
      ["wins", 1143],
      ["placement_points", 1261],
      ["eliminations", 1375],
      ["total_points", 1493],
    ];
    const img = new Image();
    img.src = "/images/standing-template.jpg";
    await new Promise<void>((ok, fail) => {
      img.onload = () => ok();
      img.onerror = () => fail(new Error("Template missing"));
    }).catch(() => undefined);

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 6;
      desk.standings.slice(0, 12).forEach((team, i) => {
        ctx.font = '700 56px "Barlow Condensed", "Arial Narrow", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText(String(team.team_name || "").toUpperCase(), 390, ROWS[i], 540);
        ctx.textAlign = "center";
        COLS.forEach(([key, x]) => ctx.fillText(String(team[key] ?? 0), x, ROWS[i], 90));
      });
    } else {
      ctx.fillStyle = "#18171d";
      ctx.fillRect(0, 0, W, H);
    }

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `Overall-Standing-${Date.now()}.png`;
    a.click();
    pushToast({ tone: "success", title: "Standing Poster PNG downloaded" });
  };

  const controlOverlay = async (view: string, command: "show" | "hide" | "replay") => {
    const res = await apiFetch("/api/desk/overlay-state", {
      method: "POST",
      body: JSON.stringify({ view, command }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Overlay command failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: `${view.toUpperCase()} → ${command.toUpperCase()}` });
  };

  const syncToLiveTournament = async () => {
    const clean = parseIds();
    if (clean.length === 0) return;
    const res = await apiFetch<{ tournamentSlug: string; teamsSynced: number; matchNumber: number }>(
      "/api/desk/sync-tournament",
      {
        method: "POST",
        body: JSON.stringify({ tournamentSlug: syncSlug, matchIds: clean }),
      }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Live sync failed", detail: res.data.error });
      return;
    }
    pushToast({
      tone: "success",
      title: `Pushed live to Match ${res.data.matchNumber}`,
      detail: `${res.data.teamsSynced} squads synced.`,
    });
  };

  const mvpList = desk ? (mvpMode === "overall" ? desk.mvp : desk.currentMvp) : [];

  return (
    <div className="min-h-[calc(100vh-120px)] bg-[#18171d] text-[#fcfbfc]">
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#45424d] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#fc6d26]">
              [ GARENA INDIA MATCH STATS ]
            </p>
            <h1 className="mt-1 truncate text-[28px] font-[660] leading-tight tracking-[-0.03em] text-[#fcfbfc] sm:text-[40px]">
              {desk?.title || title}
            </h1>
            <p className="mt-1 text-[13px] text-[#c4cbe0]">
              Import numeric Match IDs to load standings, MVP stats, PNG posters, CSVs, and overlays.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin"
              className="inline-flex h-[40px] items-center rounded-[4px] border border-[#45424d] px-3.5 font-mono text-[11px] uppercase text-[#fcfbfc] hover:border-[#fcfbfc]"
            >
              ← Admin
            </Link>
            <Link
              href="/match-explorer"
              className="inline-flex h-[40px] items-center rounded-[4px] border border-[#45424d] px-3.5 font-mono text-[11px] uppercase text-[#fcfbfc] hover:border-[#fcfbfc]"
            >
              Explorer
            </Link>
            <button
              type="button"
              disabled={fetching}
              onClick={() => fetchDesk()}
              className="btn-primary-inverse !h-[40px] flex-1 !px-4 !text-[13px] sm:flex-none"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${fetching ? "animate-spin" : ""}`} />
              {fetching ? "Syncing..." : "Sync Matches"}
            </button>
          </div>
        </div>

        {/* Multi-Match Importer */}
        <div className="grid gap-4 border border-[#45424d] bg-[#24232a] p-4 sm:p-5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]">
              Free Fire Numeric Match IDs (one per line or comma-separated)
            </label>
            <textarea
              rows={3}
              value={idsInput}
              onChange={(e) => setIdsInput(e.target.value)}
              placeholder="Paste numeric Match ID(s)"
              className="w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3.5 py-2.5 font-mono text-[12px] text-[#fcfbfc] focus:border-[#7225ba] focus:outline-none"
            />
          </div>
          <div className="space-y-2.5 lg:col-span-3">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]">
              View Filter
            </label>
            <select
              value={selectedMatch}
              onChange={(e) => {
                setSelectedMatch(e.target.value);
                if (desk) fetchDesk(e.target.value);
              }}
              className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 font-mono text-[12px] text-[#fcfbfc]"
            >
              <option value="all">Overall ({desk?.matches.length || 0} Matches)</option>
              {desk?.matches.map((m) => (
                <option key={m.id} value={m.id}>
                  M{m.number} — {m.map} ({m.id.slice(-6)})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => downloadPosterPng()}
              disabled={!desk}
              className="inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-[4px] border border-[#45424d] bg-[#18171d] font-mono text-[11px] uppercase text-[#fcdfd2] hover:border-[#fcfbfc] disabled:opacity-25"
            >
              <ImageDown className="h-3.5 w-3.5" /> Standings PNG
            </button>
          </div>
          <div className="space-y-2.5 lg:col-span-3">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]">
              Push to Live Tournament
            </label>
            <select
              value={syncSlug}
              onChange={(e) => setSyncSlug(e.target.value)}
              className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[12px] text-[#fcfbfc]"
            >
              {tournaments.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={syncToLiveTournament}
              disabled={!desk || !syncSlug}
              className="inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-[4px] bg-[#fcfbfc] text-[12px] font-[660] text-[#18171d] hover:bg-[#e8e7eb] disabled:opacity-25"
            >
              <Zap className="h-3.5 w-3.5" /> Push to Live Site
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        {desk && (
          <div className="grid grid-cols-2 gap-px border border-[#45424d] bg-[#45424d] sm:grid-cols-5">
            {[
              { label: "Matches", value: desk.matches.length },
              { label: "Teams", value: desk.overall.length },
              { label: "Elims", value: desk.booyah?.summary.kills || 0 },
              {
                label: "Damage",
                value: (desk.booyah?.summary.damage || 0).toLocaleString("en-IN"),
              },
              { label: "Gloo Walls", value: desk.booyah?.summary.icewall_use || 0 },
            ].map((m) => (
              <div key={m.label} className="bg-[#24232a] p-3.5 sm:p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]">
                  {m.label}
                </p>
                <p className="mt-1 font-mono text-[22px] font-medium leading-none text-[#fcfbfc] tabular-nums sm:text-[26px]">
                  {m.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Swipeable Single-Row Tabs */}
        <div className="flex flex-nowrap gap-1 overflow-x-auto border-b border-[#45424d]">
          {(
            [
              { key: "overall", label: "Overall PT" },
              { key: "results", label: "Result Table" },
              { key: "current", label: "Current Match" },
              { key: "mvp", label: "MVP" },
              { key: "h2h", label: "Head to Head" },
              { key: "booyah", label: "BOOYAH Stats" },
              { key: "overlays", label: "Overlays & CSV" },
              { key: "settings", label: "Settings" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`relative shrink-0 whitespace-nowrap px-3.5 py-3 font-mono text-[11px] uppercase tracking-wider transition sm:px-4 ${
                tab === item.key ? "text-[#fcfbfc]" : "text-[#c4cbe0] hover:text-[#fcfbfc]"
              }`}
            >
              {item.label}
              {tab === item.key && (
                <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#7225ba]" />
              )}
            </button>
          ))}
        </div>

        {/* Empty Prompt when no match synced yet */}
        {!desk && tab !== "settings" && (
          <div className="border border-[#45424d] bg-[#24232a] px-6 py-14 text-center text-[14px] text-[#c4cbe0]">
            Paste one or more numeric Free Fire Match IDs above and click{" "}
            <strong className="text-[#fcfbfc]">Sync Matches</strong>.
          </div>
        )}

        {/* OVERALL PT */}
        {tab === "overall" && desk && (
          <div className="border border-[#45424d] bg-[#24232a]">
            {/* Mobile Cards (<md) */}
            <div className="divide-y divide-[#45424d]/70 md:hidden">
              {desk.standings.map((t) => (
                <div key={t.key} className="space-y-1.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-[15px] font-[660] text-[#fcfbfc]">
                      <span className="mr-2 font-mono text-[#fcdfd2]">
                        #{String(t.position).padStart(2, "0")}
                      </span>
                      {t.team_name}
                    </p>
                    <span className="font-mono text-[20px] font-medium text-[#fcfbfc] tabular-nums">
                      {t.total_points}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#c4cbe0]">
                    {t.matches_played}M · {t.wins}W · {t.placement_points} Place · {t.eliminations}K ·{" "}
                    {t.damage.toLocaleString("en-IN")} DMG
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[700px] text-left">
                <thead className="border-b border-[#45424d] bg-[#212028] font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Squad</th>
                    <th className="px-3 py-3 text-center">M</th>
                    <th className="px-3 py-3 text-center text-[#fcdfd2]">Booyah</th>
                    <th className="px-3 py-3 text-center">Place</th>
                    <th className="px-3 py-3 text-center">Elims</th>
                    <th className="px-3 py-3 text-center">Damage</th>
                    <th className="px-4 py-3 text-right text-[#fcfbfc]">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#45424d]/70">
                  {desk.standings.map((t) => (
                    <tr key={t.key} className={t.position === 1 ? "bg-[#fcfbfc]/[0.06]" : ""}>
                      <td className="px-4 py-3 font-mono text-[18px] font-medium text-[#fcdfd2] tabular-nums">
                        {String(t.position).padStart(2, "0")}
                      </td>
                      <td className="px-4 py-3 font-[600] text-[#fcfbfc]">
                        {t.team_name}
                        {t.champion && (
                          <span className="ml-2 bg-[#fcfbfc] px-2 py-0.5 font-mono text-[9px] text-[#18171d]">
                            Champion
                          </span>
                        )}
                        {!t.champion && t.eligible && (
                          <span className="ml-2 border border-[#e53c97] px-2 py-0.5 font-mono text-[9px] text-[#fcdfd2]">
                            Rush Eligible
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#c4cbe0]">
                        {t.matches_played}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] font-medium text-[#fcdfd2]">
                        {t.wins}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#f7f7f5]">
                        {t.placement_points}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#fcfbfc]">
                        {t.eliminations}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#c4cbe0]">
                        {t.damage.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[20px] font-medium text-[#fcfbfc] tabular-nums">
                        {t.total_points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* RESULT TABLE */}
        {tab === "results" && desk && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-[660] text-[#fcfbfc]">Official Result Table</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadCsv("result_table")}
                  className="h-[38px] rounded-[4px] border border-[#45424d] px-4 font-mono text-[11px] uppercase text-[#fcfbfc]"
                >
                  ↓ CSV
                </button>
                <button
                  type="button"
                  onClick={() => downloadPosterPng()}
                  className="h-[38px] rounded-[4px] bg-[#fcfbfc] px-4 text-[12px] font-[660] text-[#18171d]"
                >
                  Export PNG
                </button>
              </div>
            </div>
            <div className="overflow-x-auto border border-[#45424d] bg-[#24232a]">
              <table className="w-full min-w-[540px] text-left">
                <thead className="border-b border-[#45424d] bg-[#212028] font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-3 py-3 text-center">M</th>
                    <th className="px-3 py-3 text-center text-[#fcdfd2]">Booyah</th>
                    <th className="px-3 py-3 text-center">Place</th>
                    <th className="px-3 py-3 text-center">Kills</th>
                    <th className="px-4 py-3 text-right text-[#fcfbfc]">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#45424d]/70">
                  {desk.standings.map((t) => (
                    <tr key={t.key} className={t.position === 1 ? "bg-[#fcfbfc]/[0.08]" : ""}>
                      <td className="px-4 py-3 font-mono text-[16px] text-[#fcdfd2]">#{t.position}</td>
                      <td className="px-4 py-3 font-[600] text-[#fcfbfc]">{t.team_name}</td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#c4cbe0]">
                        {t.matches_played}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#fcdfd2]">
                        {t.wins}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#f7f7f5]">
                        {t.placement_points}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[12px] text-[#fcfbfc]">
                        {t.eliminations}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[18px] font-medium text-[#fcfbfc]">
                        {t.total_points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CURRENT MATCH */}
        {tab === "current" && desk && (
          <div className="space-y-3">
            {desk.current.map((t) => {
              const open = expandedTeam === t.key;
              return (
                <div key={t.key} className="border border-[#45424d] bg-[#24232a]">
                  <button
                    type="button"
                    onClick={() => setExpandedTeam(open ? null : t.key)}
                    className="flex w-full flex-col gap-2 px-4 py-3.5 text-left hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 font-mono text-[20px] font-medium text-[#fcdfd2] tabular-nums">
                        #{t.position}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[16px] font-[660] text-[#fcfbfc] sm:text-[18px]">
                          {t.team_name}
                        </p>
                        <p className="font-mono text-[10px] text-[#c4cbe0]">
                          {t.damage.toLocaleString("en-IN")} DMG · {t.icewall_use} Walls ·{" "}
                          {t.medkit_use} Meds
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 font-mono text-[11px] sm:gap-6">
                      <span className="text-[#f7f7f5]">{t.eliminations}K</span>
                      <span className="text-[#c4cbe0]">{t.placement_points}P</span>
                      <span className="text-[18px] font-medium text-[#fc6d26]">
                        {t.total_points} PTS
                      </span>
                    </div>
                  </button>
                  {open && (
                    <div className="grid gap-3 border-t border-[#45424d]/70 bg-[#18171d] p-4 sm:grid-cols-2 lg:grid-cols-4">
                      {t.players.map((p) => (
                        <div key={p.id} className="border border-[#45424d] bg-[#24232a] p-3.5 text-[12px]">
                          <p className="font-[660] text-[#fcfbfc]">{p.player_name}</p>
                          <p className="mt-1 font-mono text-[11px] text-[#fcdfd2]">
                            {p.kills}K · {p.damage} DMG · {p.headshots} HS · {p.kill_share}%
                          </p>
                          {p.top_gun && (
                            <p className="mt-1.5 font-mono text-[10px] text-[#c4cbe0]">
                              Top Gun: {p.top_gun.name} ({p.top_gun.kills}K)
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* MVP */}
        {tab === "mvp" && desk && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["overall", "current"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMvpMode(m)}
                  className={`h-[36px] rounded-[4px] px-4 font-mono text-[11px] uppercase ${
                    mvpMode === m
                      ? "bg-[#fcfbfc] text-[#18171d]"
                      : "border border-[#45424d] text-[#c4cbe0]"
                  }`}
                >
                  {m === "overall" ? "Overall MVP" : "Selected Match MVP"}
                </button>
              ))}
            </div>
            <div className="overflow-x-auto border border-[#45424d] bg-[#24232a]">
              <table className="w-full min-w-[660px] text-left text-[12px]">
                <thead className="border-b border-[#45424d] bg-[#212028] font-mono text-[10px] uppercase text-[#c4cbe0]">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Squad</th>
                    <th className="px-3 py-3 text-center">Elims</th>
                    <th className="px-3 py-3 text-center">Damage</th>
                    <th className="px-3 py-3 text-center">HS</th>
                    <th className="px-3 py-3 text-center">Share</th>
                    <th className="px-4 py-3 text-right">Top Weapon</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#45424d]/70">
                  {mvpList.slice(0, 20).map((p) => (
                    <tr key={p.player_id}>
                      <td className="px-4 py-3 font-mono text-[#fcdfd2]">#{p.position}</td>
                      <td className="px-4 py-3 font-[600] text-[#fcfbfc]">{p.player_name}</td>
                      <td className="px-4 py-3 text-[#c4cbe0]">{p.team_name}</td>
                      <td className="px-3 py-3 text-center font-mono text-[#fc6d26]">
                        {p.eliminations}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[#f7f7f5]">
                        {p.damage.toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-3 text-center font-mono text-[#c4cbe0]">{p.headshots}</td>
                      <td className="px-3 py-3 text-center font-mono text-[#fcdfd2]">
                        {p.kill_share}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#f7f7f5]">
                        {p.top_gun ? `${p.top_gun.name} (${p.top_gun.kills}K)` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HEAD TO HEAD */}
        {tab === "h2h" && desk?.h2h && (
          <div className="grid gap-5 md:grid-cols-11 md:items-center">
            {desk.h2h.teams.map((tm, idx) => (
              <div
                key={tm.team_name}
                className={`${
                  idx === 0 ? "md:col-span-5" : "md:col-span-5 md:col-start-7"
                } border-t-4 border-[#7225ba] bg-[#24232a] p-5 sm:p-8`}
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#fcdfd2]">
                  0{idx + 1} / Elimination Leader
                </p>
                <h2 className="mt-2 break-words text-[28px] font-[660] leading-tight text-[#fcfbfc] sm:text-[36px]">
                  {tm.team_name}
                </h2>
                <p className="mt-3 font-mono text-[44px] font-medium leading-none text-[#fc6d26] tabular-nums sm:text-[56px]">
                  {tm.eliminations}
                  <span className="ml-2 text-[12px] text-[#c4cbe0]">ELIMS</span>
                </p>
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#45424d] pt-4 font-mono text-[12px]">
                  <div>
                    <span className="block text-[9px] text-[#c4cbe0]">RANK</span>#{tm.overall.position}
                  </div>
                  <div>
                    <span className="block text-[9px] text-[#c4cbe0]">WINS</span>
                    {tm.overall.wins}
                  </div>
                  <div>
                    <span className="block text-[9px] text-[#c4cbe0]">KILLS</span>
                    {tm.overall.eliminations}
                  </div>
                </div>
              </div>
            ))}
            <div className="hidden md:col-start-6 md:row-start-1 md:flex md:items-center md:justify-center">
              <Swords className="h-9 w-9 text-[#fcdfd2]" />
            </div>
          </div>
        )}

        {/* BOOYAH STATS */}
        {tab === "booyah" && desk?.booyah && <BooyahDeskPanel desk={desk} />}

        {/* OVERLAYS & CSV (All 6 themes supported!) */}
        {tab === "overlays" && desk && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 border border-[#45424d] bg-[#24232a] p-4 sm:p-6">
              <h2 className="flex items-center gap-2 text-[20px] font-[660] text-[#fcfbfc]">
                <Tv className="h-5 w-5 text-[#fc6d26]" /> OBS / vMix Overlays
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {BROADCAST_THEMES.map((th) => (
                  <button
                    key={th.key}
                    type="button"
                    onClick={() => setOverlayTheme(th.key)}
                    className={`flex flex-col items-start gap-1 rounded-[4px] border px-2.5 py-2 text-left ${
                      overlayTheme === th.key
                        ? "border-[#fcfbfc] bg-[#3a3a3f]"
                        : "border-[#45424d] bg-[#18171d]"
                    }`}
                  >
                    <span className="block h-[3px] w-full" style={{ backgroundImage: th.swatch }} />
                    <span className="w-full truncate text-[11px] font-[600] text-[#fcfbfc]">
                      {th.label
                        .replace("DragonHex ", "")
                        .replace("FFWS ", "")
                        .replace("FFIC / SEA ", "")}
                    </span>
                  </button>
                ))}
              </div>
              {(["overall", "current", "h2h", "booyah", "booyah_mvp"] as const).map((view) => (
                <div key={view} className="space-y-2 border border-[#45424d] bg-[#18171d] p-3.5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-mono text-[12px] font-medium text-[#fcfbfc]">{view}</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => controlOverlay(view, "show")}
                        className="rounded-[4px] bg-[#fcfbfc] px-2.5 py-1 text-[11px] font-[660] text-[#18171d]"
                      >
                        Show
                      </button>
                      <button
                        type="button"
                        onClick={() => controlOverlay(view, "hide")}
                        className="rounded-[4px] border border-[#45424d] px-2.5 py-1 font-mono text-[10px] uppercase text-[#f7f7f5]"
                      >
                        Hide
                      </button>
                      <button
                        type="button"
                        onClick={() => controlOverlay(view, "replay")}
                        className="rounded-[4px] border border-[#fc6d26]/60 px-2.5 py-1 font-mono text-[10px] uppercase text-[#fcdfd2]"
                      >
                        Replay
                      </button>
                      <button
                        type="button"
                        onClick={() => copyOverlayUrl(view)}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-[#45424d] px-2.5 py-1 font-mono text-[10px] uppercase text-[#fcfbfc]"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                      <Link
                        href={`/desk/overlay?view=${view}&theme=${overlayTheme}&${desk.linkQuery}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-[4px] bg-[#fcfbfc] px-2.5 py-1 text-[11px] font-[660] text-[#18171d]"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border border-[#45424d] bg-[#24232a] p-4 sm:p-6">
              <h2 className="flex items-center gap-2 text-[20px] font-[660] text-[#fcfbfc]">
                <Download className="h-5 w-5 text-[#fcdfd2]" /> CSV Exports (11)
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { type: "result_table", label: "Result Table CSV" },
                  { type: "overall_standings", label: "Overall Standings CSV" },
                  { type: "current_standings", label: "Current Match CSV" },
                  { type: "mvp", label: "MVP Leaderboard CSV" },
                  { type: "mvp_details", label: "MVP & Top Guns CSV" },
                  { type: "head2head", label: "Head to Head CSV" },
                  { type: "head2head_matrix", label: "H2H Kill Matrix CSV" },
                  { type: "booyah_squad", label: "BOOYAH Squad CSV" },
                  { type: "booyah_mvp", label: "BOOYAH MVP CSV" },
                  { type: "booyah_arsenal", label: "Arsenal Weapons CSV" },
                  { type: "booyah_stories", label: "Statistical Stories CSV" },
                ].map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => downloadCsv(item.type)}
                    className="flex items-center justify-between rounded-[4px] border border-[#45424d] bg-[#18171d] px-3.5 py-2.5 text-left text-[12px] text-[#fcfbfc] hover:border-[#fcfbfc]"
                  >
                    <span>{item.label}</span>
                    <Download className="h-3.5 w-3.5 shrink-0 text-[#fcdfd2]" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === "settings" && (
          <div className="max-w-xl space-y-4 border border-[#45424d] bg-[#24232a] p-5 sm:p-6">
            <h2 className="text-[20px] font-[660] text-[#fcfbfc]">Desk Settings</h2>
            <div>
              <label className="block font-mono text-[10px] uppercase text-[#c4cbe0]">
                Overlay Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[14px] text-[#fcfbfc]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-[#c4cbe0]">
                Organizer Label
              </label>
              <input
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                className="mt-1.5 h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[14px] text-[#fcfbfc]"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-[#c4cbe0]">
                Champion Rush Threshold (PTS)
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value) || 110)}
                className="mt-1.5 h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 font-mono text-[14px] text-[#fcfbfc]"
              />
            </div>
            <button
              type="button"
              onClick={() => fetchDesk()}
              className="btn-primary-inverse !h-[44px] w-full sm:w-auto"
            >
              Apply &amp; Refresh Desk
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
