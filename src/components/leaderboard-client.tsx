"use client";

import { useEffect, useState } from "react";
import { Crosshair, Flame, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import type { PublicUser } from "@/lib/types";

interface SquadRow {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  logoAccent: string;
  region: string;
  matchesPlayed: number;
  booyahs: number;
  killPts: number;
  totalPts: number;
}

export function LeaderboardClient() {
  const [windowTab, setWindowTab] = useState<"WEEKLY" | "MONTHLY" | "ALL_TIME">("WEEKLY");
  const [squads, setSquads] = useState<SquadRow[]>([]);
  const [mvps, setMvps] = useState<(PublicUser & { rank: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ squadLeaderboard: SquadRow[]; mvpPlayers: (PublicUser & { rank: number })[] }>(
      `/api/leaderboard?window=${windowTab}`
    ).then((res) => {
      if (res.ok) {
        setSquads(res.data.squadLeaderboard);
        setMvps(res.data.mvpPlayers);
      }
      setLoading(false);
    });
  }, [windowTab]);

  return (
    <div className="space-y-10">
      {/* Slanted deployment-style tab switch matching design.md */}
      <div className="flex flex-nowrap gap-1 overflow-x-auto border-b border-[#d1d0d3]">
        {(
          [
            { key: "WEEKLY", label: "Weekly" },
            { key: "MONTHLY", label: "Monthly" },
            { key: "ALL_TIME", label: "All Time" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setWindowTab(tab.key)}
            className={`h-[48px] shrink-0 whitespace-nowrap rounded-t-[8px] px-5 text-[14px] transition sm:h-[52px] sm:min-w-[160px] sm:px-6 sm:text-[16px] ${
              windowTab === tab.key
                ? "bg-[#18171d] font-[600] text-[#fcfbfc]"
                : "bg-[#e8e7eb] text-[#18171d] hover:bg-[#d1d0d3]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!loading && squads.length >= 3 && (
        <div className="grid gap-6 md:grid-cols-3">
          {squads.slice(0, 3).map((row) => (
            <div
              key={row.teamId}
              className={`bg-[#fcfbfc] p-6 ${
                row.rank === 1 ? "brand-gradient-border" : "border border-[#d1d0d3]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] uppercase text-[#74717a]">
                  [ RANK #{row.rank} ]
                </span>
                {row.rank === 1 && <Trophy className="h-5 w-5 text-[#fc6d26]" />}
              </div>
              <h2 className="type-h3 mt-2 text-[#18171d]">{row.teamName}</h2>
              <p className="font-mono text-[12px] uppercase text-[#74717a]">
                [{row.teamTag}] · {row.region}
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#e8e7eb] pt-4 font-mono tabular-nums">
                <div>
                  <span className="block text-[10px] uppercase text-[#74717a]">Pts</span>
                  <span className="text-[20px] font-medium text-[#18171d]">{row.totalPts}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#74717a]">Kills</span>
                  <span className="text-[20px] font-medium text-[#18171d]">{row.killPts}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#74717a]">Booyah</span>
                  <span className="text-[20px] font-medium text-[#7759c2]">{row.booyahs}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="overflow-x-auto border border-[#d1d0d3] bg-[#fcfbfc] lg:col-span-8">
          <table className="w-full min-w-[540px] text-left">
            <thead className="border-b border-[#d1d0d3] bg-[#f2f1f5] font-mono text-[11px] uppercase text-[#74717a]">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Squad</th>
                <th className="px-3 py-3 text-center">Matches</th>
                <th className="px-3 py-3 text-center">Booyah</th>
                <th className="px-3 py-3 text-center">Kills</th>
                <th className="px-4 py-3 text-right">Total Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8e7eb]">
              {squads.length > 0 ? (
                squads.map((s) => (
                  <tr key={s.teamId} className="hover:bg-[#f2f1f5]/60">
                    <td className="px-4 py-3.5 font-mono text-[15px] font-medium text-[#18171d] tabular-nums">
                      {String(s.rank).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="h-5 w-1" style={{ backgroundColor: s.logoAccent }} />
                        <span className="font-[600] text-[#18171d]">{s.teamName}</span>
                        <span className="font-mono text-[11px] text-[#74717a]">[{s.teamTag}]</span>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono text-[12px] text-[#74717a]">
                      {s.matchesPlayed}
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono text-[12px] font-medium text-[#18171d]">
                      {s.booyahs}
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono text-[12px] text-[#18171d]">
                      {s.killPts}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[18px] font-medium text-[#18171d] tabular-nums">
                      {s.totalPts}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[14px] text-[#74717a]">
                    No match results yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border border-[#d1d0d3] bg-[#fcfbfc] lg:col-span-4">
          <div className="flex items-center gap-2 border-b border-[#d1d0d3] bg-[#f2f1f5] px-5 py-3.5">
            <Flame className="h-4 w-4 text-[#fc6d26]" />
            <h3 className="text-[16px] font-[660] text-[#18171d]">MVP Fraggers</h3>
          </div>
          <ul className="divide-y divide-[#e8e7eb]">
            {mvps.length > 0 ? (
              mvps.map((p) => (
                <li key={p.id} className="flex items-center justify-between px-5 py-3.5">
                  <div>
                    <p className="font-[600] text-[#18171d]">
                      <span className="mr-2 font-mono text-[12px] text-[#74717a]">#{p.rank}</span>
                      {p.ign}
                    </p>
                    <p className="font-mono text-[11px] uppercase text-[#74717a]">
                      {p.inGameRole} · K/D {p.stats.kd.toFixed(2)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[12px] font-medium text-[#18171d]">
                    <Crosshair className="h-3.5 w-3.5 text-[#fc6d26]" />
                    {p.stats.kills}
                  </span>
                </li>
              ))
            ) : (
              <li className="px-5 py-10 text-center text-[14px] text-[#74717a]">
                No player stats yet.
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
