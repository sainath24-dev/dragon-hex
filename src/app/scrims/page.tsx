import type { Metadata } from "next";
import { LobbyGrid } from "@/components/lobby-grid";
import { normalizeLobby } from "@/lib/lobbies";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daily Free Fire Scrims — BR & CS (Squad / Duo / Solo)",
  description:
    "Join daily Free Fire MAX Battle Royale and Clash Squad scrims across Squad, Duo, and Solo formats.",
};

export default async function ScrimsPage() {
  const db = await readDb();
  const slots = db.scrimSlots.map(normalizeLobby);

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] bg-[#fcfbfc] py-16">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ DAILY SCRIMS ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Scrims</h1>
          <p className="mt-3 max-w-[540px] text-[17px] leading-[26px] text-[#74717a]">
            Pick your time slot, tap Details for room rules, and register in one step.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1170px] px-4 py-14 sm:px-6">
        <LobbyGrid initialSlots={slots} category="SCRIMS" />
      </section>
    </div>
  );
}
