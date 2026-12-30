"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronRight } from "lucide-react";
import { PixelMosaic } from "./pixel-mosaic";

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
  return (
    <section className="relative overflow-hidden bg-[#18171d] text-[#fcfbfc]">
      {/* Faint dot dither across graphite canvas */}
      <div className="pointer-events-none absolute inset-0 hero-dot-grid opacity-80" />

      {/* Vertical engineering guide lines */}
      <div className="pointer-events-none absolute inset-0 mx-auto max-w-[1170px] border-x border-[#45424d]/40">
        <div className="hidden h-full w-1/3 border-r border-[#45424d]/25 lg:block" />
        <div className="hidden h-full w-2/3 border-r border-[#45424d]/25 lg:block" />
      </div>

      {/* Pixel staircase mosaic climbing bottom edge */}
      <div className="pointer-events-none absolute bottom-0 left-0 opacity-90">
        <PixelMosaic variant="dark" align="left" />
      </div>
      <div className="pointer-events-none absolute bottom-0 right-0 opacity-90">
        <PixelMosaic variant="dark" align="right" />
      </div>

      {/* Vertical mono rail stamp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-6 top-24 hidden select-none font-mono text-[11px] uppercase tracking-[0.35em] text-[#45424d] xl:block"
        style={{ writingMode: "vertical-rl" }}
      >
        BUILD WITH DRAGONHEX
      </div>

      <div className="relative z-10 mx-auto grid min-h-[540px] max-w-[1170px] items-center gap-10 px-4 py-14 sm:min-h-[640px] sm:gap-12 sm:px-6 sm:py-20 lg:min-h-[760px] lg:grid-cols-12 lg:py-28">
        {/* Left Headline Stack */}
        <div className="lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-6 flex flex-wrap items-center gap-3"
          >
            {liveNow && liveSlug ? (
              <Link
                href={`/live/${liveSlug}`}
                className="inline-flex items-center gap-2 border border-[#45424d] bg-[#36353a]/80 px-3 py-1.5 font-mono text-[12px] uppercase text-[#fcfbfc] backdrop-blur-[10px] transition hover:border-[#fcfbfc]"
              >
                <span className="h-2 w-2 rounded-full bg-[#e53c97] animate-live-dot" />
                [ LIVE · MATCH {liveMatchNumber} ]
                {liveTitle && <span className="hidden text-[#a2a1a6] sm:inline">{liveTitle}</span>}
              </Link>
            ) : (
              <p className="type-eyebrow text-[#a2a1a6]">[ FREE FIRE MAX ESPORTS ]</p>
            )}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="type-display text-[#fcfbfc]"
          >
            Play sharp.
            <br />
            Go live.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className="mt-5 max-w-[540px] text-[17px] font-normal leading-[26px] tracking-[-0.015em] text-[#a2a1a6] sm:mt-6 sm:text-[22px] sm:leading-[31px] lg:text-[24px]"
          >
            Tournaments, daily scrims, live points tables, and squad voice rooms — built in one
            clean console.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6"
          >
            <Link href="/tournaments" className="btn-hero-gradient">
              <span>Browse tournaments</span>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </Link>

            <Link
              href={liveSlug ? `/live/${liveSlug}` : "/live"}
              className="btn-tertiary-on-dark"
            >
              <span>Live standings</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>

        {/* Right Staggered Translucent Hero Tiles */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.28 }}
          className="flex flex-col gap-4 lg:col-span-5 lg:items-end"
        >
          <Link
            href="/live"
            className="group w-full border border-white/10 bg-[#36353a]/85 p-5 backdrop-blur-[12px] transition hover:border-white/30 sm:max-w-[370px] sm:p-6"
          >
            <div className="flex items-center justify-between">
              <span className="type-eyebrow-sm text-[#a2a1a6]">[ LIVE STANDINGS ]</span>
              <span className="brand-gradient-text font-mono text-[13px] font-medium">LIVE</span>
            </div>
            <p className="mt-3 text-[18px] font-[660] leading-7 text-[#fcfbfc]">
              Watch tournaments live and track auto-updating points tables in real time.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-[14px] text-[#fcfbfc] opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100">
              Watch live <ChevronRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/scrims"
            className="group w-full border border-white/10 bg-[#36353a]/70 p-5 backdrop-blur-[12px] transition hover:border-white/30 sm:max-w-[370px] sm:p-6 lg:mr-8"
          >
            <div className="flex items-center justify-between">
              <span className="type-eyebrow-sm text-[#a2a1a6]">[ DAILY SCRIMS ]</span>
              <span className="font-mono text-[12px] text-[#fc6d26]">ROOMS</span>
            </div>
            <p className="mt-3 text-[18px] font-[660] leading-7 text-[#fcfbfc]">
              Direct squad registration with Room ID &amp; password release for verified teams.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-[14px] text-[#fcfbfc] opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100">
              View schedule <ChevronRight className="h-4 w-4" />
            </span>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
