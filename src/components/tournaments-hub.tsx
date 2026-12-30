"use client";

import { useState } from "react";
import { LobbyGrid } from "./lobby-grid";
import { TournamentsBrowser } from "./tournaments-browser";
import type { TournamentSummaryCard } from "./tournament-card";
import type { NormalizedLobby } from "@/lib/lobbies";

type HubTab = "TOURNAMENTS" | "SCRIMS" | "CHAMPION_RUSH";

export function TournamentsHub({
  tournaments,
  lobbies,
  initialTab = "TOURNAMENTS",
}: {
  tournaments: TournamentSummaryCard[];
  lobbies: NormalizedLobby[];
  initialTab?: HubTab;
}) {
  const [tab, setTab] = useState<HubTab>(initialTab);

  const scrimsCount = lobbies.filter((l) => l.category === "SCRIMS").length;
  const rushCount = lobbies.filter((l) => l.category === "CHAMPION_RUSH").length;

  return (
    <div className="space-y-10">
      {/* 3-Part Deployment-Style Tab Bar matching design.md */}
      <div className="flex flex-nowrap gap-1 overflow-x-auto border-b border-[#d1d0d3]">
        {(
          [
            { key: "TOURNAMENTS", label: `Tournaments (${tournaments.length})` },
            { key: "SCRIMS", label: `Scrims (${scrimsCount})` },
            { key: "CHAMPION_RUSH", label: `Champion Rush (${rushCount})` },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`h-[48px] shrink-0 whitespace-nowrap rounded-t-[8px] px-4 text-[14px] transition sm:h-[52px] sm:min-w-[170px] sm:px-6 sm:text-[15px] ${
              tab === item.key
                ? "bg-[#18171d] font-[600] text-[#fcfbfc]"
                : "bg-[#e8e7eb] text-[#18171d] hover:bg-[#d1d0d3]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "TOURNAMENTS" && <TournamentsBrowser initial={tournaments} />}

      {tab === "SCRIMS" && <LobbyGrid initialSlots={lobbies} category="SCRIMS" />}

      {tab === "CHAMPION_RUSH" && <LobbyGrid initialSlots={lobbies} category="CHAMPION_RUSH" />}
    </div>
  );
}
