"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ChevronRight, Mic, Radio, Swords } from "lucide-react";
import { AmbientTicker, SpotlightCard } from "./aaa-fx";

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
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);

  return (
    <div className="relative bg-[#11131a]">
      <section
        ref={sectionRef}
        className="relative flex min-h-[560px] items-center overflow-hidden bg-[#11131a] text-[#f8fafc] sm:min-h-[640px] lg:min-h-[720px]"
      >
        {/* Clean subtle arena photography with smooth scroll parallax */}
        <motion.div style={{ y: bgY }} className="pointer-events-none absolute inset-0">
          <img
            src="/images/hero-arena.jpg"
            alt=""
            aria-hidden="true"
            className="animate-arena-drift h-[112%] w-full object-cover opacity-35"
          />
        </motion.div>

        {/* Clean slate scrim so every single letter is razor-sharp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(105deg, rgba(17,19,26,0.92) 0%, rgba(17,19,26,0.78) 52%, rgba(17,19,26,0.88) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1200px] items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12">
          {/* Left Headline Stack */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mb-5"
            >
              {liveNow && liveSlug ? (
                <Link
                  href={`/live/${liveSlug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#ff4d2e]/50 bg-[#ff4d2e]/15 px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-wider text-white transition hover:bg-[#ff4d2e]/25"
                >
                  <span className="h-2 w-2 rounded-full bg-[#ff4d2e] animate-live-dot" />
                  Live · Match {liveMatchNumber}
                  {liveTitle && <span className="hidden text-[#ffd6cc] sm:inline">· {liveTitle}</span>}
                </Link>
              ) : (
                <p className="type-eyebrow text-[#38bdf8]">Free Fire MAX Esports</p>
              )}
            </motion.div>

            <h1 className="type-display text-white">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  className="block"
                  initial={{ y: "90%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                >
                  Play sharp.
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-1">
                <motion.span
                  className="block text-[#ff6b4a]"
                  initial={{ y: "90%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  Go live.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="mt-5 max-w-[520px] text-[17px] leading-7 text-[#d4d9e6] sm:text-[19px]"
            >
              Free Fire MAX tournaments, daily scrims, real-time points tables, and built-in squad voice rooms.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.32 }}
              className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <Link href="/tournaments" className="btn-hero-gradient w-full sm:w-auto">
                <span>Browse tournaments</span>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </Link>

              <Link
                href={liveSlug ? `/live/${liveSlug}` : "/live"}
                className="btn-outline-dark !min-h-[54px] w-full !px-6 sm:w-auto"
              >
                <Radio className="h-4 w-4 text-[#ff4d2e]" />
                <span>Watch live</span>
              </Link>
            </motion.div>
          </div>

          {/* Right Clean Elevated Shortcut Cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-3.5 lg:col-span-5"
          >
            <SpotlightCard className="border border-white/14 bg-[#1c202c]/95 shadow-lg hover:border-[#ff4d2e]/50">
              <Link href="/live" className="group block p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#ff8668]">
                    <Radio className="h-3.5 w-3.5" /> Live Broadcast
                  </span>
                  <span className="badge-promo">On Air</span>
                </div>
                <h2 className="mt-2.5 text-[20px] font-bold text-white">Live points table</h2>
                <p className="mt-1 text-[14px] leading-5 text-[#b8c0d4]">
                  Updates automatically after every match with tiebreakers.
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[#38bdf8] transition group-hover:translate-x-1">
                  Open live hub <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            </SpotlightCard>

            <SpotlightCard className="border border-white/14 bg-[#1c202c]/95 shadow-lg hover:border-[#38bdf8]/50">
              <Link href="/scrims" className="group block p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                    <Swords className="h-3.5 w-3.5" /> Daily Scrims
                  </span>
                  <span className="badge-pill text-[#d4d9e6]">BR &amp; CS</span>
                </div>
                <h2 className="mt-2.5 text-[20px] font-bold text-white">Book squad slots</h2>
                <p className="mt-1 text-[14px] leading-5 text-[#b8c0d4]">
                  Squad, Duo, and Solo lobbies with Room ID unlock before start.
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[#38bdf8] transition group-hover:translate-x-1">
                  View schedule <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            </SpotlightCard>

            <SpotlightCard className="border border-white/14 bg-[#1c202c]/95 shadow-lg hover:border-white/30">
              <Link href="/voice" className="group flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#38bdf8]/15 text-[#38bdf8]">
                    <Mic className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[16px] font-bold text-white">Squad voice chat</p>
                    <p className="text-[13px] text-[#b8c0d4]">Create Duo, Trio, or Squad rooms</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#b8c0d4] transition group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            </SpotlightCard>
          </motion.div>
        </div>
      </section>

      <AmbientTicker
        items={[
          "Free Fire MAX",
          "Daily Scrims",
          "Champion Rush",
          "Live Points Table",
          "Squad Voice Rooms",
          "Cuttack Esports Arena",
        ]}
      />
    </div>
  );
}
