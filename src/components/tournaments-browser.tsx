"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { TournamentCard, type TournamentSummaryCard } from "./tournament-card";

export function TournamentsBrowser({ initial }: { initial: TournamentSummaryCard[] }) {
  const [status, setStatus] = useState("ALL");
  const [format, setFormat] = useState("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initial.filter((t) => {
      if (status !== "ALL" && t.status !== status) return false;
      if (format !== "ALL" && t.format !== format) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.tier.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [initial, status, format, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border border-white/12 bg-[#1c202c] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "LIVE", "OPEN", "COMPLETED"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatus(st)}
              className={`rounded-[4px] px-4 py-2 text-[14px] font-[600] transition ${
                status === st
                  ? "bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white"
                  : "border border-white/12 bg-[#11131a] text-[#f4f5f8] hover:bg-[#242938]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            aria-label="Filter by format"
            className="input-console !h-[42px] w-full sm:!w-auto sm:min-w-[140px]"
          >
            <option value="ALL">All Formats</option>
            <option value="SQUAD">Squad</option>
            <option value="DUO">Duo</option>
            <option value="SOLO">Solo</option>
          </select>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#b8c0d4]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tournaments..."
              className="input-console !h-[42px] w-full pl-9"
            />
          </div>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <TournamentCard key={t.id} tournament={t} />
          ))}
        </div>
      ) : (
        <div className="border border-white/12 bg-[#1c202c] px-6 py-16 text-center text-[15px] text-[#b8c0d4]">
          No tournaments match your current filter.
        </div>
      )}
    </div>
  );
}
