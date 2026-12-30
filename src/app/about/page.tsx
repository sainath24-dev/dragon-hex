import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Gamepad2, ImagePlus, MapPin, Monitor, Trophy, Users } from "lucide-react";
import { PixelMosaic } from "@/components/pixel-mosaic";
import { SITE_CONFIG } from "@/lib/site-config";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About — DragonHex Gaming Cafe & Esports Arena",
  description:
    "About DragonHex Gaming Cafe & Esports Arena in Cuttack, Odisha — high-end gaming PCs, console lounge, LAN events, and multi-game tournaments.",
};

const GAMES_LINEUP = [
  { name: "Free Fire MAX", tag: "MOBILE", desc: "Daily BR/CS scrims, Champion Rush & cup tournaments." },
  { name: "Valorant", tag: "PC", desc: "High-refresh gaming PCs built for 5v5 competitive play." },
  { name: "BGMI", tag: "MOBILE", desc: "Squad lobbies, custom rooms, and local LAN qualifiers." },
  { name: "Counter-Strike 2", tag: "PC", desc: "Tactical FPS nights and weekend brackets." },
  { name: "EA Sports FC 25", tag: "CONSOLE", desc: "1v1 and 2v2 couch matchups in the console lounge." },
  { name: "Tekken 8 & GTA V", tag: "CONSOLE / PC", desc: "Casual hangouts, fighters, and party sessions." },
];

function PhotoSlot({
  src,
  alt,
  label,
}: {
  src?: string;
  alt: string;
  label: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className="aspect-[16/9] w-full border-b border-white/12 object-cover"
      />
    );
  }
  return (
    <div className="flex aspect-[16/9] w-full flex-col items-center justify-center border-b border-white/12 bg-[#1c202c] px-6 text-center text-[#b8c0d4]">
      <ImagePlus className="h-7 w-7 text-[#ff6a00]" strokeWidth={1.6} />
      <p className="mt-2 font-mono text-[11px] uppercase tracking-wider">[ {label} ]</p>
      <p className="mt-1 text-[12px]">Upload real photo in Admin → People &amp; Logs → Cafe</p>
    </div>
  );
}

export default async function AboutPage() {
  const db = await readDb();
  const photos = db.cafePhotos ?? {};

  return (
    <div className="bg-[#11131a] text-[#f4f5f8]">
      {/* Arena Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#151821] py-16 text-[#fcfbfc] sm:py-24">
        <img
          src="/images/stage-royal-amethyst.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#11131a] via-[#11131a]/75 to-[#11131a]/55"
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#c4cbe0]">[ ABOUT DRAGONHEX ]</p>
          <h1 className="type-h1 mt-3 max-w-[760px] text-[#fcfbfc]">
            Gaming cafe &amp; esports arena.
          </h1>
          <p className="mt-4 max-w-[580px] text-[17px] leading-[27px] text-[#c4cbe0]">
            DragonHex is a gaming lounge and tournament hub in Cuttack, Odisha — built for PC,
            console, and mobile esports players.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 font-mono text-[12px] text-[#fcdfd2]">
            <MapPin className="h-4 w-4 text-[#ff6a00]" />
            CDA Sector-12 (Markat Nagar), Cuttack, Odisha 753014
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/tournaments" className="btn-primary-inverse">
              Browse events
            </Link>
            <Link href="/news" className="btn-tertiary-on-dark">
              <span>Latest news</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Cafe Zones (Real Admin-Uploaded Photos Only) */}
      <section className="mx-auto max-w-[1170px] px-4 py-16 sm:px-6 sm:py-20">
        <p className="type-eyebrow text-[#b8c0d4]">[ OUR SETUP ]</p>
        <h2 className="type-h2 mt-2 text-[#f4f5f8]">Play your way</h2>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <article className="border border-white/12 bg-[#11131a]">
            <PhotoSlot
              src={photos.pcArena}
              alt="DragonHex PC Gaming Arena"
              label="REAL PC ARENA PHOTO"
            />
            <div className="p-6 sm:p-8">
              <Monitor className="h-6 w-6 text-[#ff6a00]" strokeWidth={1.75} />
              <h3 className="type-h3 mt-3 text-[#f4f5f8]">PC Gaming Arena</h3>
              <p className="mt-2 text-[15px] leading-6 text-[#b8c0d4]">
                High-FPS competitive PC setups made for Valorant, CS2, GTA V, and squad bootcamps.
              </p>
            </div>
          </article>

          <article className="border border-white/12 bg-[#11131a]">
            <PhotoSlot
              src={photos.consoleLounge}
              alt="DragonHex Console Lounge"
              label="REAL CONSOLE LOUNGE PHOTO"
            />
            <div className="p-6 sm:p-8">
              <Gamepad2 className="h-6 w-6 text-[#ff6a00]" strokeWidth={1.75} />
              <h3 className="type-h3 mt-3 text-[#f4f5f8]">Console Lounge</h3>
              <p className="mt-2 text-[15px] leading-6 text-[#b8c0d4]">
                Large-screen console zone for FC 25, Tekken 8, and relaxed matches with friends.
              </p>
            </div>
          </article>
        </div>

        {/* Highlights row */}
        <div className="mt-10 grid gap-px border border-white/12 bg-white/10 sm:grid-cols-3">
          {[
            { icon: Trophy, title: "LAN & Online Events", body: "Regular Free Fire MAX cups, scrims, and local arena brackets." },
            { icon: Users, title: "Community Hub", body: "Meet local squads, host bootcamps, and join voice rooms." },
            { icon: MapPin, title: "Cuttack Arena", body: "Located at CDA Sector-12 (Markat Nagar), Odisha." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-[#11131a] p-7">
                <Icon className="h-5 w-5 text-[#ff6a00]" strokeWidth={1.75} />
                <h3 className="mt-3 text-[18px] font-[660] text-[#f4f5f8]">{item.title}</h3>
                <p className="mt-1.5 text-[14px] leading-6 text-[#b8c0d4]">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Multi-Game Lineup */}
      <section className="bg-[#151821] py-16 text-[#fcfbfc] sm:py-20">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#c4cbe0]">[ GAMES ]</p>
          <h2 className="type-h2 mt-2 text-[#fcfbfc]">Games we play &amp; host</h2>

          <div className="mt-10 grid gap-px border border-white/12 bg-[#45424d] sm:grid-cols-2 lg:grid-cols-3">
            {GAMES_LINEUP.map((g) => (
              <div key={g.name} className="bg-[#151821] p-6">
                <p className="font-mono text-[10px] uppercase text-[#fcdfd2]">[ {g.tag} ]</p>
                <h3 className="mt-2 text-[20px] font-[660] text-[#fcfbfc]">{g.name}</h3>
                <p className="mt-2 text-[14px] leading-6 text-[#c4cbe0]">{g.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Connect Strip */}
      <section className="mx-auto max-w-[1170px] px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-6 border border-white/12 bg-[#1c202c] p-8 md:flex-row md:items-center">
          <div>
            <p className="type-eyebrow-sm text-[#b8c0d4]">[ FOLLOW US ]</p>
            <h2 className="type-h3 mt-2 text-[#f4f5f8]">See the latest from the cafe</h2>
            <p className="mt-1 text-[14px] text-[#b8c0d4]">
              Event posters, real arena clips, and daily updates on Instagram and YouTube.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              Instagram
            </a>
            <a
              href={SITE_CONFIG.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline"
            >
              YouTube
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
