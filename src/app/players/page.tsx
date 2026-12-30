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
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] bg-[#fcfbfc] py-16">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ ROSTER &amp; LFT ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Players directory</h1>
          <p className="mt-4 max-w-[600px] text-[18px] leading-[26px] text-[#74717a]">
            Filter players by role and Looking-For-Team status. Contact details remain private.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1170px] px-4 py-14 sm:px-6">
        <PlayersBrowser players={players} />
      </section>
    </div>
  );
}
