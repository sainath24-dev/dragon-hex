import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/leaderboard-client";

export const metadata: Metadata = {
  title: "Rankings — Weekly & Monthly Squad Leaderboard",
  description:
    "Track top-ranked Free Fire MAX squads, Booyah counts, total eliminations, and MVP fraggers.",
};

export default function LeaderboardPage() {
  return (
    <div className="bg-[#11131a] text-[#f4f5f8]">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#151821] py-16 sm:py-20">
        <img
          src="/images/stage-ffws-gold.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#11131a] via-[#11131a]/75 to-[#11131a]/60"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#ffc107]">// RANKINGS</p>
          <h1 className="type-h1 mt-2 text-white">Leaderboard</h1>
          <p className="mt-3 max-w-[600px] font-hud text-[18px] font-semibold text-[#cbd5e1]">
            Top squads, Booyahs, and MVP fraggers.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <LeaderboardClient />
      </section>
    </div>
  );
}
