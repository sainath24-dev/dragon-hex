import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Gamepad2, MapPin, Monitor, Trophy, Users } from "lucide-react";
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
  {
    name: "Free Fire MAX",
    tag: "MOBILE",
    desc: "Daily BR/CS scrims, Champion Rush & cup tournaments.",
    image: "/images/games/freefire-max.jpg",
  },
  {
    name: "Valorant",
    tag: "PC",
    desc: "High-refresh gaming PCs built for 5v5 competitive play.",
    image: "/images/games/valorant.jpg",
  },
  {
    name: "BGMI",
    tag: "MOBILE",
    desc: "Squad lobbies, custom rooms, and local LAN qualifiers.",
    image: "/images/games/bgmi.jpg",
  },
  {
    name: "Counter-Strike 2",
    tag: "PC",
    desc: "Tactical FPS nights and weekend brackets.",
    image: "/images/games/cs2.jpg",
  },
  {
    name: "EA Sports FC 25",
    tag: "CONSOLE",
    desc: "1v1 and 2v2 couch matchups in the console lounge.",
    image: "/images/games/fc25.jpg",
  },
  {
    name: "Tekken 8 & GTA V",
    tag: "CONSOLE / PC",
    desc: "Casual hangouts, fighters, and party sessions.",
    image: "/images/games/tekken8.jpg",
    secondaryImage: "/images/games/gtav.jpg",
  },
];

const CAFE_GALLERY = [
  {
    src: "/images/cafe/pc-arena.jpg",
    caption: "PC Arena & Racing Simulator",
  },
  {
    src: "/images/cafe/console-lounge.jpg",
    caption: "PS5 Console Lounge",
  },
  {
    src: "/images/cafe/console-players.jpg",
    caption: "Live Versus Nights",
  },
  {
    src: "/images/cafe/pc-squads.jpg",
    caption: "Squad LAN Bootcamp",
  },
];

function PhotoSlot({
  src,
  fallbackSrc,
  alt,
}: {
  src?: string;
  fallbackSrc: string;
  alt: string;
}) {
  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#d1d0d3] bg-[#18171d]">
      <img
        src={src || fallbackSrc}
        alt={alt}
        className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
      />
    </div>
  );
}

export default async function AboutPage() {
  const db = await readDb();
  const photos = db.cafePhotos ?? {};

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      {/* Dark Hero */}
      <section className="relative overflow-hidden bg-[#18171d] py-16 text-[#fcfbfc] sm:py-24">
        <div className="pointer-events-none absolute inset-0 hero-dot-grid opacity-70" />
        <div className="pointer-events-none absolute bottom-0 right-0 opacity-85">
          <PixelMosaic variant="dark" align="right" />
        </div>
        <div className="relative z-10 mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#a2a1a6]">[ ABOUT DRAGONHEX ]</p>
          <h1 className="type-h1 mt-3 max-w-[760px] text-[#fcfbfc]">
            Gaming cafe &amp; esports arena.
          </h1>
          <p className="mt-4 max-w-[580px] text-[17px] leading-[27px] text-[#a2a1a6]">
            DragonHex is a gaming lounge and tournament hub in Cuttack, Odisha — built for PC,
            console, and mobile esports players.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 font-mono text-[12px] text-[#fcdfd2]">
            <MapPin className="h-4 w-4 text-[#fc6d26]" />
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

      {/* Cafe Zones (Real DragonHex Arena Photos, overridable in Admin) */}
      <section className="mx-auto max-w-[1170px] px-4 py-16 sm:px-6 sm:py-20">
        <p className="type-eyebrow text-[#74717a]">[ OUR SETUP ]</p>
        <h2 className="type-h2 mt-2 text-[#18171d]">Play your way</h2>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <article className="border border-[#d1d0d3] bg-[#fcfbfc]">
            <PhotoSlot
              src={photos.pcArena}
              fallbackSrc="/images/cafe/pc-arena.jpg"
              alt="DragonHex PC Gaming Arena & Sim Rig in Cuttack"
            />
            <div className="p-6 sm:p-8">
              <Monitor className="h-6 w-6 text-[#fc6d26]" strokeWidth={1.75} />
              <h3 className="type-h3 mt-3 text-[#18171d]">PC Gaming Arena</h3>
              <p className="mt-2 text-[15px] leading-6 text-[#74717a]">
                High-FPS competitive PC setups and racing simulator made for Valorant, CS2, GTA V, and squad bootcamps.
              </p>
            </div>
          </article>

          <article className="border border-[#d1d0d3] bg-[#fcfbfc]">
            <PhotoSlot
              src={photos.consoleLounge}
              fallbackSrc="/images/cafe/console-lounge.jpg"
              alt="DragonHex PS5 Console Lounge in Cuttack"
            />
            <div className="p-6 sm:p-8">
              <Gamepad2 className="h-6 w-6 text-[#fc6d26]" strokeWidth={1.75} />
              <h3 className="type-h3 mt-3 text-[#18171d]">Console Lounge</h3>
              <p className="mt-2 text-[15px] leading-6 text-[#74717a]">
                Large-screen PS5 console zone for FC 25, Tekken 8, and relaxed matches with friends.
              </p>
            </div>
          </article>
        </div>

        {/* Real Arena Photo Strip */}
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {CAFE_GALLERY.map((item) => (
            <figure key={item.src} className="overflow-hidden border border-[#d1d0d3] bg-[#fcfbfc]">
              <img
                src={item.src}
                alt={item.caption}
                className="aspect-[16/10] w-full object-cover"
              />
              <figcaption className="border-t border-[#e8e7eb] px-3 py-2 font-mono text-[10px] uppercase text-[#74717a]">
                {item.caption}
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Highlights row */}
        <div className="mt-10 grid gap-px border border-[#d1d0d3] bg-[#d1d0d3] sm:grid-cols-3">
          {[
            { icon: Trophy, title: "LAN & Online Events", body: "Regular Free Fire MAX cups, scrims, and local arena brackets." },
            { icon: Users, title: "Community Hub", body: "Meet local squads, host bootcamps, and join voice rooms." },
            { icon: MapPin, title: "Cuttack Arena", body: "Located at CDA Sector-12 (Markat Nagar), Odisha." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-[#fcfbfc] p-7">
                <Icon className="h-5 w-5 text-[#fc6d26]" strokeWidth={1.75} />
                <h3 className="mt-3 text-[18px] font-[660] text-[#18171d]">{item.title}</h3>
                <p className="mt-1.5 text-[14px] leading-6 text-[#74717a]">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Multi-Game Lineup */}
      <section className="bg-[#18171d] py-16 text-[#fcfbfc] sm:py-20">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#a2a1a6]">[ GAMES ]</p>
          <h2 className="type-h2 mt-2 text-[#fcfbfc]">Games we play &amp; host</h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GAMES_LINEUP.map((g) => (
              <div
                key={g.name}
                className="group overflow-hidden border border-[#45424d] bg-[#24232a] transition hover:border-[#fcfbfc]/50"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#45424d] bg-[#18171d]">
                  {g.secondaryImage ? (
                    <div className="grid h-full w-full grid-cols-2">
                      <img
                        src={g.image}
                        alt={g.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                      />
                      <img
                        src={g.secondaryImage}
                        alt="GTA V"
                        className="h-full w-full border-l border-[#45424d] object-cover transition duration-300 group-hover:scale-[1.04]"
                      />
                    </div>
                  ) : (
                    <img
                      src={g.image}
                      alt={g.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                    />
                  )}
                  <span className="absolute bottom-2 left-2 bg-[#18171d]/85 px-2 py-0.5 font-mono text-[10px] uppercase text-[#fcdfd2]">
                    {g.tag}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-[20px] font-[660] text-[#fcfbfc]">{g.name}</h3>
                  <p className="mt-1.5 text-[14px] leading-6 text-[#a2a1a6]">{g.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Connect Strip */}
      <section className="mx-auto max-w-[1170px] px-4 py-16 sm:px-6">
        <div className="flex flex-col justify-between gap-6 border border-[#d1d0d3] bg-[#f2f1f5] p-8 md:flex-row md:items-center">
          <div>
            <p className="type-eyebrow-sm text-[#74717a]">[ FOLLOW US ]</p>
            <h2 className="type-h3 mt-2 text-[#18171d]">See the latest from the cafe</h2>
            <p className="mt-1 text-[14px] text-[#74717a]">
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
