import type { Metadata } from "next";
import { PlayersBrowser } from "@/components/players-browser";
import { sanitizeUserPublic } from "@/lib/security";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Players & LFT Directory",
  description: "Discover Free Fire players by role, stats, and Looking-For-Team status.",
};

export default async function PlayersPage() {
  const db = await readDb();
  const players = db.users
    .filter((u) => !u.banned && (u.role === "PLAYER" || u.role === "CAPTAIN"))
    .map((u) => sanitizeUserPublic(u, false));

  return (
    <div className="bg-[#08080c] text-[#f4f5f8]">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#090a10] py-16 sm:py-20">
        <img
          src="/images/stage-mecha-titanium.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08080c] via-[#08080c]/75 to-[#08080c]/60"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#00d2ff]">// ROSTER &amp; LFT</p>
          <h1 className="type-h1 mt-2 text-white">Players</h1>
          <p className="mt-3 max-w-[600px] font-hud text-[18px] font-semibold text-[#cbd5e1]">
            Filter Free Fire players by role or LFT status.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <PlayersBrowser players={players} />
      </section>
    </div>
  );
}
