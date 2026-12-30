"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";
import type { DeskData } from "@/lib/garena-stats";

export default function MatchExplorerPage() {
  const { user, loading: authLoading, pushToast } = useAuth();
  const [matchId, setMatchId] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DeskData | null>(null);

  const isStaff =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "SCORER";

  if (authLoading) {
    return (
      <div className="mx-auto max-w-[1170px] px-4 py-20 text-[15px] text-[#74717a]">
        Loading match explorer...
      </div>
    );
  }

  if (!user || !isStaff) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#fc6d26]" />
        <h1 className="type-h2 mt-4 text-[#18171d]">Admin access required</h1>
        <p className="mt-3 text-[15px] text-[#74717a]">
          Match Explorer is an admin broadcast tool. Sign in with a staff account to inspect
          Garena match IDs.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      pushToast({ tone: "error", title: "Sign in required", detail: "Log in to fetch match stats." });
      return;
    }
    setLoading(true);
    const res = await apiFetch<DeskData>(`/api/desk/match?id=${encodeURIComponent(matchId.trim())}`);
    setLoading(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Lookup failed", detail: res.data.error });
      return;
    }
    setData(res.data);
  };

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] bg-[#fcfbfc] py-10 sm:py-16">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ GARENA INDIA API ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Match explorer</h1>
          <p className="mt-3 max-w-[620px] text-[16px] leading-[24px] text-[#74717a] sm:mt-4 sm:text-[18px] sm:leading-[26px]">
            Enter a numeric Free Fire Match ID to view squad placements, kills, damage, and weapons.
          </p>

          <form onSubmit={search} className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
            <div className="relative w-full sm:max-w-[460px] sm:flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#74717a]" />
              <input
                type="text"
                required
                inputMode="numeric"
                value={matchId}
                onChange={(e) => setMatchId(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter numeric Free Fire Match ID"
                className="input-console w-full pl-10 font-mono"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={loading} className="btn-primary flex-1 sm:flex-none">
                {loading ? "Fetching..." : "Inspect match"}
              </button>
              <Link
                href={`/desk?ids=${encodeURIComponent(matchId)}`}
                className="btn-outline flex-1 sm:flex-none"
              >
                Open in desk <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-[1170px] px-4 py-10 sm:px-6 sm:py-14">
        {data ? (
          <div className="space-y-6 sm:space-y-8">
            <div className="grid grid-cols-2 gap-px border border-[#d1d0d3] bg-[#d1d0d3] sm:grid-cols-4">
              <div className="bg-[#fcfbfc] p-4 sm:p-5">
                <p className="font-mono text-[10px] uppercase text-[#74717a] sm:text-[11px]">[ MAP ]</p>
                <p className="mt-1.5 truncate text-[18px] font-[660] text-[#18171d] sm:mt-2 sm:text-[24px]">
                  {data.matches[0]?.map}
                </p>
              </div>
              <div className="bg-[#fcfbfc] p-4 sm:p-5">
                <p className="font-mono text-[10px] uppercase text-[#74717a] sm:text-[11px]">[ TEAMS ]</p>
                <p className="mt-1.5 font-mono text-[22px] font-medium text-[#18171d] sm:mt-2 sm:text-[28px]">
                  {data.current.length}
                </p>
              </div>
              <div className="bg-[#fcfbfc] p-4 sm:p-5">
                <p className="font-mono text-[10px] uppercase text-[#74717a] sm:text-[11px]">[ GLOO WALLS ]</p>
                <p className="mt-1.5 font-mono text-[22px] font-medium text-[#18171d] sm:mt-2 sm:text-[28px]">
                  {data.booyah?.summary.icewall_use || 0}
                </p>
              </div>
              <div className="bg-[#fcfbfc] p-4 sm:p-5">
                <p className="font-mono text-[10px] uppercase text-[#74717a] sm:text-[11px]">[ TOP WEAPON ]</p>
                <p className="mt-1.5 truncate text-[18px] font-[660] text-[#18171d] sm:mt-2 sm:text-[24px]">
                  {data.booyah?.summary.top_weapon?.name || "—"}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
              {data.current.map((t) => (
                <div key={t.key} className="border border-[#d1d0d3] bg-[#fcfbfc] p-4 sm:p-6">
                  <div className="flex items-start justify-between gap-3 border-b border-[#e8e7eb] pb-3">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] uppercase text-[#74717a]">
                        [ RANK #{t.position} ]
                      </span>
                      <h2 className="type-h4 truncate text-[#18171d]">{t.team_name}</h2>
                    </div>
                    <span className="shrink-0 font-mono text-[20px] font-medium text-[#18171d] tabular-nums sm:text-[24px]">
                      {t.total_points} PTS
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5 text-[14px]">
                    {t.players.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                        <span className="truncate font-[500] text-[#18171d]">{p.player_name}</span>
                        <span className="font-mono text-[11px] text-[#74717a] sm:text-[12px]">
                          {p.kills}K · {p.damage} dmg · {p.headshots} HS
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="border border-[#d1d0d3] bg-[#f2f1f5] px-6 py-16 text-center text-[15px] text-[#74717a]">
            Enter a Match ID above to load live Garena Free Fire stats.
          </div>
        )}
      </section>
    </div>
  );
}
