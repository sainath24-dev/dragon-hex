"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ChevronRight, Crosshair, Mic, Radio, Swords } from "lucide-react";
import { AmbientTicker, ArenaParticles, SpotlightCard } from "./aaa-fx";

interface HeroStageProps {
  liveSlug?: string;
  liveTitle?: string;
  liveMatchNumber?: number;
  liveNow: boolean;
}

export function HeroStage({
  liveSlug,
  liveTitle,
  liveMatchNumber = 1,
  liveNow,
}: HeroStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.15]);
  const copyY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  return (
    <div className="relative bg-[#08080c]">
      <section
        ref={sectionRef}
        className="relative flex min-h-[600px] items-center overflow-hidden bg-[#08080c] text-[#f4f5f8] sm:min-h-[680px] lg:min-h-[820px]"
      >
        {/* Painted AAA Championship Arena Backdrop with scroll parallax */}
        <motion.div
          style={{ y: bgY, scale: bgScale }}
          className="pointer-events-none absolute inset-0"
        >
          <img
            src="/images/stage-ffws-fire.jpg"
            alt=""
            aria-hidden="true"
            className="animate-arena-drift h-full w-full object-cover opacity-75"
          />
        </motion.div>

        {/* Cinematic Fire + Hex-Ice atmospheric grading & vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 70% at 15% 60%, rgba(255,59,31,0.28), transparent 65%), radial-gradient(ellipse 55% 65% at 88% 30%, rgba(0,210,255,0.24), transparent 62%), linear-gradient(180deg, rgba(8,8,12,0.52) 0%, rgba(8,8,12,0.34) 45%, rgba(8,8,12,0.96) 100%)",
          }}
        />

        {/* Subtle tactical perspective floor lines */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 aaa-scanlines opacity-35" />

        {/* Live 60fps floating fire embers + electric blue sparks */}
        <ArenaParticles variant="dual" density={54} className="opacity-85" />

        {/* Side vertical coordinate stamps */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-5 top-1/2 hidden -translate-y-1/2 select-none font-mono text-[10px] uppercase tracking-[0.42em] text-white/25 xl:block"
          style={{ writingMode: "vertical-rl" }}
        >
          SEC-12 // CUTTACK // 20.46°N
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 select-none font-mono text-[10px] uppercase tracking-[0.42em] text-[#00d2ff]/40 xl:block"
          style={{ writingMode: "vertical-rl" }}
        >
          DRAGONHEX // ARENA V2
        </div>

        {/* Hero Foreground */}
        <motion.div
          style={{ y: copyY }}
          className="relative z-10 mx-auto grid w-full max-w-[1240px] items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12"
        >
          {/* Left Headline Stack */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 flex flex-wrap items-center gap-3"
            >
              {liveNow && liveSlug ? (
                <Link
                  href={`/live/${liveSlug}`}
                  className="aaa-slant-pill inline-flex items-center gap-2.5 border border-[#ff3b1f]/60 bg-[#ff3b1f]/18 px-4 py-1.5 font-hud text-[12px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-md transition hover:bg-[#ff3b1f]/30"
                >
                  <span className="h-2 w-2 rounded-full bg-[#ff3b1f] animate-live-dot" />
                  LIVE · MATCH {liveMatchNumber}
                  {liveTitle && <span className="hidden text-[#ffd5c8] sm:inline">· {liveTitle}</span>}
                </Link>
              ) : (
                <span className="aaa-slant-pill inline-flex items-center gap-2 border border-[#00d2ff]/45 bg-[#00d2ff]/12 px-4 py-1.5 font-hud text-[12px] font-bold uppercase tracking-[0.2em] text-[#7de7ff] backdrop-blur-md">
                  <Crosshair className="h-3.5 w-3.5" />
                  FREE FIRE MAX ESPORTS
                </span>
              )}
            </motion.div>

            <h1 className="type-display text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.75)]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  className="block"
                  initial={{ y: "105%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.62, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                >
                  PLAY <span className="brand-fire-text">SHARP.</span>
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-1">
                <motion.span
                  className="block"
                  initial={{ y: "105%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.62, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  GO <span className="brand-ice-text">LIVE.</span>
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.28 }}
              className="mt-5 max-w-[560px] font-hud text-[19px] font-semibold leading-snug text-[#cbd5e1] sm:text-[22px]"
            >
              Competitive Free Fire MAX tournaments, daily scrims, real-time points tables, and built-in squad voice rooms.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.36 }}
              className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5"
            >
              <Link href="/tournaments" className="btn-hero-gradient">
                <span>Enter Tournaments</span>
                <ArrowRight className="h-6 w-6 shrink-0" />
              </Link>

              <Link
                href={liveSlug ? `/live/${liveSlug}` : "/live"}
                className="btn-outline-dark !min-h-[64px] !px-7"
              >
                <Radio className="h-4 w-4 text-[#ff3b1f]" />
                <span>Watch Live</span>
              </Link>
            </motion.div>

            {/* Quick telemetry bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/15 pt-5 font-hud text-[12px] font-bold uppercase tracking-[0.2em] text-[#9aa0b4]"
            >
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rotate-45 bg-[#ff3b1f]" /> 12-TEAM 6+6 SCORING
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rotate-45 bg-[#ffc107]" /> INSTANT ROOM ID
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rotate-45 bg-[#00d2ff]" /> LIVE VOICE ROOMS
              </span>
            </motion.div>
          </div>

          {/* Right Floating 3D Command Plates */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.68, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-4 lg:col-span-5 lg:items-end"
          >
            <div className="w-full sm:max-w-[390px]">
              <SpotlightCard
                glowColor="rgba(255, 59, 31, 0.32)"
                tilt={6}
                className="aaa-chamfer border border-[#ff3b1f]/40 bg-[#10111a]/88 backdrop-blur-xl transition-colors hover:border-[#ff6a00]"
              >
                <Link href="/live" className="group block p-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-hud text-[11px] font-bold uppercase tracking-[0.22em] text-[#ff8a65]">
                      <Radio className="h-3.5 w-3.5 animate-pulse" /> LIVE BROADCAST
                    </span>
                    <span className="badge-promo">ON AIR</span>
                  </div>
                  <h2 className="mt-3 font-display text-[32px] font-black uppercase leading-none tracking-[0.02em] text-white">
                    Live Points Table
                  </h2>
                  <p className="mt-2 text-[14px] leading-5 text-[#9aa0b4]">
                    Auto-updating standings after every match with tiebreakers and OBS overlays.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 font-hud text-[13px] font-bold uppercase tracking-[0.16em] text-[#ff8a65] transition group-hover:translate-x-1 group-hover:text-white">
                    Open Live Hub <ChevronRight className="h-4 w-4" />
                  </span>
                </Link>
              </SpotlightCard>
            </div>

            <div className="w-full sm:max-w-[390px] lg:mr-8">
              <SpotlightCard
                glowColor="rgba(0, 210, 255, 0.32)"
                tilt={6}
                className="aaa-chamfer border border-[#00d2ff]/35 bg-[#0f1320]/86 backdrop-blur-xl transition-colors hover:border-[#00d2ff]"
              >
                <Link href="/scrims" className="group block p-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-hud text-[11px] font-bold uppercase tracking-[0.22em] text-[#7de7ff]">
                      <Swords className="h-3.5 w-3.5" /> DAILY SCRIMS
                    </span>
                    <span className="badge-pill text-[#00d2ff]">BR &amp; CS</span>
                  </div>
                  <h2 className="mt-3 font-display text-[32px] font-black uppercase leading-none tracking-[0.02em] text-white">
                    Book Squad Slots
                  </h2>
                  <p className="mt-2 text-[14px] leading-5 text-[#9aa0b4]">
                    Fast Squad, Duo &amp; Solo lobbies with Room ID unlock before drop.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 font-hud text-[13px] font-bold uppercase tracking-[0.16em] text-[#7de7ff] transition group-hover:translate-x-1 group-hover:text-white">
                    View Schedule <ChevronRight className="h-4 w-4" />
                  </span>
                </Link>
              </SpotlightCard>
            </div>

            <div className="w-full sm:max-w-[390px] lg:mr-2">
              <SpotlightCard
                glowColor="rgba(255, 193, 7, 0.28)"
                tilt={6}
                className="aaa-chamfer-sm border border-[#ffc107]/30 bg-[#141219]/84 backdrop-blur-xl transition-colors hover:border-[#ffc107]"
              >
                <Link href="/voice" className="group flex items-center justify-between gap-4 px-5 py-4">
                  <div className="flex items-center gap-3.5">
                    <div className="aaa-chamfer-sm flex h-10 w-10 shrink-0 items-center justify-center bg-[#ffc107]/15 text-[#ffc107]">
                      <Mic className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-display text-[22px] font-black uppercase leading-none text-white">
                        Squad Voice Chat
                      </p>
                      <p className="mt-0.5 font-hud text-[11px] font-bold uppercase tracking-[0.14em] text-[#9aa0b4]">
                        Create Duo / Squad Rooms
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#ffc107] transition group-hover:translate-x-1" />
                </Link>
              </SpotlightCard>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* Skewed High-Energy Esports Marquee */}
      <AmbientTicker
        items={[
          "FREE FIRE MAX",
          "DAILY SCRIMS",
          "CHAMPION RUSH",
          "LIVE POINTS TABLE",
          "SQUAD VOICE ROOMS",
          "23 OBS SCENES",
          "CUTTACK ARENA",
        ]}
      />
    </div>
  );
}
