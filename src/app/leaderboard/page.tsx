import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/leaderboard-client";

export const metadata: Metadata = {
  title: "Rankings — Weekly & Monthly Squad Leaderboard",
  description:
    "Track top-ranked Free Fire MAX squads, Booyah counts, total eliminations, and MVP fraggers.",
};

export default function LeaderboardPage() {
  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] bg-[#fcfbfc] py-16">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ RANKINGS ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Leaderboard</h1>
          <p className="mt-4 max-w-[600px] text-[18px] leading-[26px] text-[#74717a]">
            Top squads and fraggers across tournaments and daily scrims.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1170px] px-4 py-14 sm:px-6">
        <LeaderboardClient />
      </section>
    </div>
  );
}
