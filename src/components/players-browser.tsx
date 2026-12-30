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
      <div className="flex flex-col gap-4 border border-white/12 bg-[#1c202c] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "IGL", "RUSHER", "SNIPER", "SUPPORT", "FLEX"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-[4px] px-3.5 py-2 text-[13px] font-[600] transition ${
                role === r
                  ? "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
                  : "border border-white/12 bg-[#11131a] text-[#f4f5f8] hover:bg-[#242938]"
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
                ? "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
                : "border border-white/12 bg-[#ff3b1f]/20 text-[#ff8a65]"
            }`}
          >
            LFT Only
          </button>
        </div>

        <div className="relative w-full lg:w-60">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#b8c0d4]" />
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
            <div key={p.id} className="border border-white/12 bg-[#11131a] p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden border border-white/25 bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white">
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
                      <span className="font-mono text-[10px] uppercase text-[#b8c0d4]">
                        [ {p.inGameRole} ]
                      </span>
                      {p.lookingForTeam && <span className="badge-promo">LFT</span>}
                    </div>
                    <h2 className="type-h4 mt-1 flex items-center gap-1.5 truncate text-[#f4f5f8]">
                      {p.ign}
                      {p.verified && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#38bdf8]" />}
                    </h2>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#b8c0d4]">
                  UID {p.ffUid.slice(0, 4)}••••{p.ffUid.slice(-2)}
                </span>
              </div>

              {(p.device || p.guildName || p.city) && (
                <p className="mt-2 font-mono text-[10px] uppercase text-[#b8c0d4]">
                  {[p.guildName, p.device, p.city].filter(Boolean).join(" · ")}
                </p>
              )}

              <p className="mt-3 line-clamp-2 text-[14px] leading-[22px] text-[#b8c0d4]">{p.bio}</p>

              {p.favoriteGames && p.favoriteGames.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {p.favoriteGames.slice(0, 4).map((g) => (
                    <span
                      key={g}
                      className="border border-white/12 bg-[#1c202c] px-2 py-0.5 font-mono text-[10px] text-[#f4f5f8]"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5 grid grid-cols-4 gap-2 border-t border-white/10 pt-4 font-mono tabular-nums">
                <div>
                  <span className="block text-[10px] uppercase text-[#b8c0d4]">K/D</span>
                  <span className="text-[14px] font-medium text-[#f4f5f8]">{p.stats.kd.toFixed(2)}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#b8c0d4]">Kills</span>
                  <span className="text-[14px] font-medium text-[#f4f5f8]">{p.stats.kills}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#b8c0d4]">Booyah</span>
                  <span className="text-[14px] font-medium text-[#38bdf8]">{p.stats.booyahs}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#b8c0d4]">Won</span>
                  <span className="text-[14px] font-medium text-[#f4f5f8]">
                    {formatInr(p.stats.earningsInr)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-white/12 bg-[#1c202c] px-6 py-14 text-center text-[15px] text-[#b8c0d4]">
          No players registered yet.
        </div>
      )}
    </div>
  );
}
