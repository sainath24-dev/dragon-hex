"use client";

import { useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import type { DeskData, GarenaSkill } from "@/lib/garena-stats";

const SCREENS = [
  ["squad", "BOOYAH Squad"],
  ["report", "Elims & Damage"],
  ["spotlight", "MVP Spotlight"],
  ["fraggers", "Top Fraggers"],
  ["standings", "Standings"],
  ["summary", "Game Summary"],
  ["clash", "Squad Clash"],
  ["stories", "Storylines"],
  ["arsenal", "Arsenal"],
  ["skills", "Skills & Loadouts"],
] as const;

type ScreenKey = (typeof SCREENS)[number][0];

function skillListText(rows?: GarenaSkill[]) {
  if (!rows || rows.length === 0) return "Unavailable";
  return rows.map((r) => [r.name, r.skill].filter(Boolean).join(" / ")).join(", ");
}

export function BooyahDeskPanel({ desk }: { desk: DeskData }) {
  const b = desk.booyah;
  const [screen, setScreen] = useState<ScreenKey>("squad");
  const [teamKey, setTeamKey] = useState(b?.winner?.key || b?.teams[0]?.key || "");
  const [playerId, setPlayerId] = useState(b?.fraggers[0]?.id || "");
  const [leftKey, setLeftKey] = useState(b?.teams[0]?.key || "");
  const [rightKey, setRightKey] = useState(b?.teams[1]?.key || "");
  const [skillCat, setSkillCat] = useState<"active" | "passive" | "pet" | "loadout">("active");
  const panelRef = useRef<HTMLDivElement>(null);

  if (!b) return null;

  const team = b.teams.find((t) => t.key === teamKey) || b.winner || b.teams[0];
  const player = b.fraggers.find((p) => p.id === playerId) || b.fraggers[0];
  const left = b.teams.find((t) => t.key === leftKey) || b.teams[0];
  const right = b.teams.find((t) => t.key === rightKey) || b.teams[1] || b.teams[0];

  const maxKills = Math.max(1, ...b.teams.map((t) => t.kills));
  const maxDamage = Math.max(1, ...b.teams.map((t) => t.damage));
  const maxWeaponKills = Math.max(1, ...b.arsenal.map((w) => w.kills));

  const skillTotals = new Map<string, { name: string; skill: string; picks: number; time: number; info: string[] }>();
  for (const t of b.teams) {
    for (const sk of t[skillCat] || []) {
      const k = `${sk.name}|${sk.skill}`;
      const existing = skillTotals.get(k) || { name: sk.name, skill: sk.skill, picks: 0, time: 0, info: [] };
      existing.picks += sk.pick_times || 0;
      existing.time += sk.time || 0;
      if (sk.info && !existing.info.includes(sk.info)) existing.info.push(sk.info);
      skillTotals.set(k, existing);
    }
  }
  const skillRows = Array.from(skillTotals.values()).sort((a, z) => z.picks - a.picks);

  return (
    <div ref={panelRef} className="space-y-5 bg-[#18171d]">
      {/* 10 Sub-Screen Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {SCREENS.map(([key, label], i) => (
            <button
              key={key}
              type="button"
              onClick={() => setScreen(key)}
              className={`border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition ${
                screen === key
                  ? "border-[#fcfbfc] bg-[#fcfbfc] text-[#18171d]"
                  : "border-[#45424d] bg-[#24232a] text-[#a2a1a6] hover:text-[#fcfbfc]"
              }`}
            >
              <span className="mr-1 opacity-60">{i === 9 ? "00" : String(i + 1).padStart(2, "0")}</span>
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => panelRef.current?.requestFullscreen?.().catch(() => undefined)}
          className="inline-flex items-center gap-1.5 border border-[#45424d] px-3 py-1.5 font-mono text-[10px] uppercase text-[#f7f7f5] hover:border-[#7225ba]"
        >
          <Maximize2 className="h-3.5 w-3.5" /> Present Screen
        </button>
      </div>

      {/* 01 BOOYAH SQUAD */}
      {screen === "squad" && team && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-[#fc6d26] bg-[#24232a] p-6">
            <div>
              <select
                value={team.key}
                onChange={(e) => setTeamKey(e.target.value)}
                className="mb-2 border border-[#45424d] bg-[#18171d] px-2.5 py-1 font-mono text-[10px] uppercase text-[#fcdfd2]"
              >
                {b.teams.map((t) => (
                  <option key={t.key} value={t.key}>{t.team_name}</option>
                ))}
              </select>
              <h2 className="font-[var(--font-display)] text-3xl font-[660] tracking-[-0.02em] text-[#fcfbfc] sm:text-5xl">
                {team.team_name}
              </h2>
              <p className="font-mono text-xs text-[#a2a1a6]">
                Placement #{team.rank} · {team.players.length} players · {team.kills} Elims · {team.damage.toLocaleString("en-IN")} DMG
              </p>
            </div>
            <div className="text-right">
              <p className="font-[var(--font-display)] text-6xl font-extrabold text-[#fcdfd2] tabular-nums">
                {team.total_points}
              </p>
              <p className="font-mono text-[10px] uppercase text-[#a2a1a6]">Total Points</p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {team.players.map((p) => (
              <div key={p.id} className="border border-[#45424d] bg-[#24232a] p-4 space-y-3">
                <div>
                  <h3 className="font-[var(--font-display)] text-2xl font-[600] tracking-[-0.01em] text-[#fcfbfc]">
                    {p.player_name}
                  </h3>
                  <p className="font-mono text-[10px] text-[#a2a1a6]">ID {p.id}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  <div><span className="block text-[9px] text-[#a2a1a6]">ELIMS</span><strong className="text-[#fc6d26]">{p.kills}</strong></div>
                  <div><span className="block text-[9px] text-[#a2a1a6]">DMG</span><strong>{p.damage}</strong></div>
                  <div><span className="block text-[9px] text-[#a2a1a6]">SHARE</span><strong className="text-[#fcdfd2]">{p.kill_share}%</strong></div>
                  <div><span className="block text-[9px] text-[#a2a1a6]">KNOCKS</span><strong>{p.knock_down}</strong></div>
                  <div><span className="block text-[9px] text-[#a2a1a6]">AST</span><strong>{p.assists}</strong></div>
                  <div><span className="block text-[9px] text-[#a2a1a6]">REV</span><strong>{p.revival_members}</strong></div>
                </div>
                <div className="space-y-1 border-t border-[#45424d]/70 pt-2.5 text-[11px] text-[#a2a1a6]">
                  <p><b className="text-[#fcfbfc]">Active:</b> {skillListText(p.active)}</p>
                  <p><b className="text-[#fcfbfc]">Passive:</b> {skillListText(p.passive)}</p>
                  <p><b className="text-[#fcfbfc]">Pet:</b> {skillListText(p.pet)}</p>
                  <p><b className="text-[#fcfbfc]">Top Gun:</b> {p.top_gun ? `${p.top_gun.name} (${p.top_gun.kills}K)` : "—"}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 02 ELIMS & DAMAGE REPORT */}
      {screen === "report" && (
        <div className="border border-[#45424d] bg-[#24232a] p-5 space-y-3">
          {[...b.teams].sort((a, z) => z.kills - a.kills).map((t) => (
            <div key={t.key} className="grid gap-3 md:grid-cols-12 md:items-center">
              <span className="md:col-span-3 truncate font-semibold text-[#fcfbfc]">{t.team_name}</span>
              <div className="md:col-span-4 flex items-center gap-2">
                <div className="h-2.5 flex-1 bg-white/[0.06]">
                  <div className="h-full bg-[#e53c97]" style={{ width: `${(t.kills / maxKills) * 100}%` }} />
                </div>
                <span className="w-8 text-right font-mono text-xs text-[#fcfbfc]">{t.kills}</span>
              </div>
              <div className="md:col-span-5 flex items-center gap-2">
                <div className="h-2.5 flex-1 bg-white/[0.06]">
                  <div className="h-full bg-[#fcfbfc]" style={{ width: `${(t.damage / maxDamage) * 100}%` }} />
                </div>
                <span className="w-16 text-right font-mono text-xs text-[#f7f7f5]">
                  {t.damage.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 03 MVP SPOTLIGHT */}
      {screen === "spotlight" && player && (
        <div className="space-y-4">
          <select
            value={player.id}
            onChange={(e) => setPlayerId(e.target.value)}
            className="border border-[#45424d] bg-[#24232a] px-3 py-2 font-mono text-xs text-[#fcfbfc]"
          >
            {b.fraggers.map((p) => (
              <option key={p.id} value={p.id}>{p.player_name} · {p.team_name}</option>
            ))}
          </select>
          <div className="border-l-4 border-[#7225ba] bg-[#24232a] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#fcdfd2]">
                  Custom MVP Spotlight · {player.team_name}
                </p>
                <h2 className="font-[var(--font-display)] text-3xl font-[660] tracking-[-0.02em] text-[#fcfbfc] sm:text-5xl">
                  {player.player_name}
                </h2>
              </div>
              <div className="text-right">
                <p className="font-[var(--font-display)] text-5xl font-extrabold text-[#fc6d26]">
                  {player.custom_mvp_score}
                </p>
                <p className="font-mono text-[10px] text-[#a2a1a6]">CUSTOM SCORE</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono text-xs">
              <div className="bg-[#18171d] p-3">Elims <strong className="block text-xl text-[#fcfbfc]">{player.kills}</strong></div>
              <div className="bg-[#18171d] p-3">Damage <strong className="block text-xl text-[#fcfbfc]">{player.damage}</strong></div>
              <div className="bg-[#18171d] p-3">Headshots <strong className="block text-xl text-[#fcdfd2]">{player.headshots}</strong></div>
              <div className="bg-[#18171d] p-3">Kill Share <strong className="block text-xl text-[#fcdfd2]">{player.kill_share}%</strong></div>
            </div>
            <p className="mt-4 text-xs text-[#a2a1a6]">
              Active: {skillListText(player.active)} · Passive: {skillListText(player.passive)} · Pet: {skillListText(player.pet)}
            </p>
          </div>
        </div>
      )}

      {/* 04 TOP FRAGGERS */}
      {screen === "fraggers" && (
        <div className="space-y-3 overflow-x-auto">
          {b.fraggers.slice(0, 5).map((p, i) => (
            <div key={p.id} className="grid min-w-[440px] grid-cols-12 items-center border border-[#45424d] bg-[#24232a] px-4 py-3.5 sm:px-5 sm:py-4">
              <span className="col-span-2 font-mono text-2xl font-medium text-[#fcdfd2] sm:text-3xl">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="col-span-4">
                <p className="font-bold text-[#fcfbfc]">{p.player_name}</p>
                <p className="font-mono text-[10px] text-[#a2a1a6]">{p.team_name}</p>
              </div>
              <span className="col-span-2 font-mono text-sm font-bold text-[#fc6d26]">{p.kills} K</span>
              <span className="col-span-2 font-mono text-xs text-[#f7f7f5]">{p.damage} DMG</span>
              <span className="col-span-2 text-right font-mono text-xs text-[#fcdfd2]">{p.kill_share}%</span>
            </div>
          ))}
        </div>
      )}

      {/* 05 STANDINGS */}
      {screen === "standings" && (
        <div className="overflow-x-auto border border-[#45424d] bg-[#24232a]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#45424d] bg-[#212028] font-mono text-[10px] uppercase text-[#a2a1a6]">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-3 py-3 text-center">Place</th>
                <th className="px-3 py-3 text-center">Elims</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#45424d]/70">
              {b.teams.map((t) => (
                <tr key={t.key}>
                  <td className="px-4 py-3 font-mono font-bold text-[#fcdfd2]">#{t.rank}</td>
                  <td className="px-4 py-3 font-semibold text-[#fcfbfc]">
                    {t.team_name}
                    {t.booyah > 0 && <span className="ml-2 bg-[#fcfbfc] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#18171d]">BOOYAH</span>}
                  </td>
                  <td className="px-3 py-3 text-center font-mono">{t.placement_points}</td>
                  <td className="px-3 py-3 text-center font-mono">{t.kills}</td>
                  <td className="px-4 py-3 text-right font-[var(--font-display)] text-2xl font-extrabold text-[#fcfbfc]">{t.total_points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 06 SUMMARY */}
      {screen === "summary" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 font-mono text-xs">
          {[
            ["Total Elims", b.summary.kills],
            ["Total Damage", b.summary.damage.toLocaleString("en-IN")],
            ["Knockdowns", b.summary.knock_down],
            ["Assists", b.summary.assists],
            ["Revives", b.summary.revival_members],
            ["Headshots", b.summary.headshots],
            ["Grenades Used", b.summary.grenade_use],
            ["Grenade Damage", b.summary.grenade_damage],
            ["Gloo Walls Used", b.summary.icewall_use],
            ["Walls Destroyed", b.summary.icewall_destroyed_times],
            ["Medkits Used", b.summary.medkit_use],
            ["Longest Kill", `${b.summary.longest_kill.distance}m`],
          ].map(([label, val]) => (
            <div key={String(label)} className="border border-[#45424d] bg-[#24232a] p-4">
              <p className="text-[10px] uppercase text-[#a2a1a6]">{label}</p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-extrabold text-[#fcfbfc]">{val}</p>
            </div>
          ))}
        </div>
      )}

      {/* 07 SQUAD CLASH */}
      {screen === "clash" && left && right && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <select value={left.key} onChange={(e) => setLeftKey(e.target.value)} className="border border-[#45424d] bg-[#24232a] px-3 py-2 font-mono text-xs text-[#fcfbfc]">
              {b.teams.map((t) => <option key={t.key} value={t.key}>Left: {t.team_name}</option>)}
            </select>
            <select value={right.key} onChange={(e) => setRightKey(e.target.value)} className="border border-[#45424d] bg-[#24232a] px-3 py-2 font-mono text-xs text-[#fcfbfc]">
              {b.teams.map((t) => <option key={t.key} value={t.key}>Right: {t.team_name}</option>)}
            </select>
          </div>
          <div className="border border-[#45424d] bg-[#24232a] divide-y divide-[#45424d]/70">
            <div className="grid grid-cols-3 bg-[#212028] px-3 py-3 text-center font-[var(--font-display)] text-base font-[660] tracking-[-0.02em] sm:px-5 sm:py-4 sm:text-2xl">
              <span className="break-words text-[#fc6d26]">{left.team_name}</span>
              <span className="text-[#a2a1a6]">VS</span>
              <span className="break-words text-[#fcdfd2]">{right.team_name}</span>
            </div>
            {(
              [
                ["TOTAL POINTS", left.total_points, right.total_points],
                ["ELIMINATIONS", left.kills, right.kills],
                ["DAMAGE", left.damage, right.damage],
                ["KNOCKDOWNS", left.knock_down, right.knock_down],
                ["ASSISTS", left.assists, right.assists],
                ["REVIVES", left.revival_members, right.revival_members],
                ["MEDKITS", left.medkit_use, right.medkit_use],
                ["GLOO WALLS", left.icewall_use, right.icewall_use],
                ["GRENADE DMG", left.grenade_damage, right.grenade_damage],
              ] as const
            ).map(([label, lv, rv]) => (
              <div key={label} className="grid grid-cols-3 px-5 py-3 text-center font-mono text-xs">
                <strong className={lv >= rv ? "text-[#fcdfd2]" : "text-[#f7f7f5]"}>{lv}</strong>
                <span className="text-[10px] text-[#a2a1a6]">{label}</span>
                <strong className={rv >= lv ? "text-[#fcdfd2]" : "text-[#f7f7f5]"}>{rv}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 08 STORIES */}
      {screen === "stories" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {b.stories.map((s) => (
            <div key={s.source_field} className="border border-[#45424d] bg-[#24232a] p-4">
              <p className="font-mono text-[10px] uppercase text-[#fcdfd2]">{s.title}</p>
              <p className="mt-1 font-bold text-[#fcfbfc]">{s.player_name}</p>
              <p className="font-mono text-[10px] text-[#a2a1a6]">{s.team_name}</p>
              <p className="mt-2 font-[var(--font-display)] text-3xl font-extrabold text-[#fc6d26]">
                {s.value} <span className="font-mono text-[10px] text-[#a2a1a6]">{s.unit}</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 09 ARSENAL */}
      {screen === "arsenal" && (
        <div className="overflow-x-auto border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
          <div className="min-w-[380px] space-y-3">
          {b.arsenal.slice(0, 12).map((w, i) => (
            <div key={w.name} className="grid grid-cols-12 items-center gap-3 text-xs">
              <span className="col-span-1 font-mono text-[#a2a1a6]">#{i + 1}</span>
              <span className="col-span-3 truncate font-semibold text-[#fcfbfc]">{w.name}</span>
              <div className="col-span-5 h-2 bg-white/[0.06]">
                <div className="h-full bg-[#e53c97]" style={{ width: `${(w.kills / maxWeaponKills) * 100}%` }} />
              </div>
              <span className="col-span-3 text-right font-mono text-[#fcdfd2]">
                {w.kills} K · {w.damage.toLocaleString("en-IN")} DMG
              </span>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* 00 SKILLS & LOADOUTS */}
      {screen === "skills" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["active", "passive", "pet", "loadout"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSkillCat(cat)}
                className={`px-3.5 py-1.5 font-mono text-xs uppercase ${
                  skillCat === cat ? "bg-[#fcfbfc] text-[#18171d]" : "border border-[#45424d] text-[#a2a1a6]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto border border-[#45424d] bg-[#24232a]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#45424d] bg-[#212028] font-mono text-[10px] uppercase text-[#a2a1a6]">
                <tr>
                  <th className="px-4 py-3">Character / Pet</th>
                  <th className="px-4 py-3">Skill / Loadout</th>
                  <th className="px-3 py-3 text-center">Picks</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#45424d]/70">
                {skillRows.map((s) => (
                  <tr key={`${s.name}-${s.skill}`}>
                    <td className="px-4 py-3 font-semibold text-[#fcfbfc]">{s.name || "—"}</td>
                    <td className="px-4 py-3 text-[#f7f7f5]">{s.skill}</td>
                    <td className="px-3 py-3 text-center font-mono text-[#fcdfd2]">{s.picks}</td>
                    <td className="px-4 py-3 text-[#a2a1a6]">{s.info.join(" · ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
