"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Search } from "lucide-react";
import { formatInr } from "@/lib/client-api";
import type { PublicUser } from "@/lib/types";

export function PlayersBrowser({ players }: { players: PublicUser[] }) {
  const [role, setRole] = useState("ALL");
  const [lftOnly, setLftOnly] = useState(false);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return players.filter((p) => {
      if (role !== "ALL" && p.inGameRole !== role) return false;
      if (lftOnly && !p.lookingForTeam) return false;
      if (query && !p.ign.toLowerCase().includes(query) && !p.ffUid.includes(query)) return false;
      return true;
    });
  }, [players, role, lftOnly, q]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border border-[#d1d0d3] bg-[#f2f1f5] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "IGL", "RUSHER", "SNIPER", "SUPPORT", "FLEX"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-[4px] px-3.5 py-2 text-[13px] font-[600] transition ${
                role === r
                  ? "bg-[#18171d] text-[#fcfbfc]"
                  : "border border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d] hover:bg-[#e8e7eb]"
              }`}
            >
              {r}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setLftOnly((v) => !v)}
            className={`rounded-[4px] px-3.5 py-2 text-[13px] font-[600] transition ${
              lftOnly
                ? "bg-[#18171d] text-[#fcfbfc]"
                : "border border-[#d1d0d3] bg-[#fcdfd2] text-[#18171d]"
            }`}
          >
            LFT Only
          </button>
        </div>

        <div className="relative w-full lg:w-60">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#74717a]" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search IGN or FF UID..."
            className="input-console !h-[42px] w-full pl-9"
          />
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <div key={p.id} className="border border-[#d1d0d3] bg-[#fcfbfc] p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden border border-[#18171d] bg-[#18171d] text-[#fcfbfc]">
                    {p.avatarUrl ? (
                      <img src={p.avatarUrl} alt={p.ign} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-mono text-[14px] font-medium">
                        {p.ign.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase text-[#74717a]">
                        [ {p.inGameRole} ]
                      </span>
                      {p.lookingForTeam && <span className="badge-promo">LFT</span>}
                    </div>
                    <h2 className="type-h4 mt-1 flex items-center gap-1.5 truncate text-[#18171d]">
                      {p.ign}
                      {p.verified && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7759c2]" />}
                    </h2>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#74717a]">
                  UID {p.ffUid.slice(0, 4)}••••{p.ffUid.slice(-2)}
                </span>
              </div>

              {(p.device || p.guildName || p.city) && (
                <p className="mt-2 font-mono text-[10px] uppercase text-[#74717a]">
                  {[p.guildName, p.device, p.city].filter(Boolean).join(" · ")}
                </p>
              )}

              <p className="mt-3 line-clamp-2 text-[14px] leading-[22px] text-[#74717a]">{p.bio}</p>

              {p.favoriteGames && p.favoriteGames.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {p.favoriteGames.slice(0, 4).map((g) => (
                    <span
                      key={g}
                      className="border border-[#d1d0d3] bg-[#f2f1f5] px-2 py-0.5 font-mono text-[10px] text-[#18171d]"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5 grid grid-cols-4 gap-2 border-t border-[#e8e7eb] pt-4 font-mono tabular-nums">
                <div>
                  <span className="block text-[10px] uppercase text-[#74717a]">K/D</span>
                  <span className="text-[14px] font-medium text-[#18171d]">{p.stats.kd.toFixed(2)}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#74717a]">Kills</span>
                  <span className="text-[14px] font-medium text-[#18171d]">{p.stats.kills}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#74717a]">Booyah</span>
                  <span className="text-[14px] font-medium text-[#7759c2]">{p.stats.booyahs}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#74717a]">Won</span>
                  <span className="text-[14px] font-medium text-[#18171d]">
                    {formatInr(p.stats.earningsInr)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-[#d1d0d3] bg-[#f2f1f5] px-6 py-14 text-center text-[15px] text-[#74717a]">
          No players registered yet.
        </div>
      )}
    </div>
  );
}
