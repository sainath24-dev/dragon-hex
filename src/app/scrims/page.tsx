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
    <div className="bg-[#08080c] text-[#f4f5f8]">
      <section className="relative overflow-hidden border-b border-white/10 bg-[#090a10] py-16 sm:py-20">
        <img
          src="/images/stage-ffic-cyber.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08080c] via-[#08080c]/75 to-[#08080c]/60"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#00d2ff]">// DAILY SCRIMS</p>
          <h1 className="type-h1 mt-2 text-white">Scrims</h1>
          <p className="mt-3 max-w-[540px] font-hud text-[18px] font-semibold text-[#cbd5e1]">
            Pick a BR or CS lobby and lock your squad slot.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6">
        <LobbyGrid initialSlots={slots} category="SCRIMS" />
      </section>
    </div>
  );
}
