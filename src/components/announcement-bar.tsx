"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Flame } from "lucide-react";

export function AnnouncementBar() {
  const pathname = usePathname();
  if (pathname?.endsWith("/overlay")) return null;

  return (
    <div
      className="relative flex min-h-[40px] items-center justify-center overflow-hidden border-b border-white/10 bg-[#0c0d14] px-3 py-1.5 text-[#f4f5f8] sm:h-[44px] sm:px-4 sm:py-0"
      style={{
        backgroundImage:
          "linear-gradient(90deg, rgba(255,59,31,0.22) 0%, rgba(12,13,20,0.95) 42%, rgba(12,13,20,0.95) 58%, rgba(0,210,255,0.22) 100%)",
      }}
    >
      <div className="mx-auto flex max-w-[1240px] items-center justify-center gap-2.5 text-center font-hud text-[13px] font-bold uppercase tracking-[0.14em] sm:text-[14px]">
        <span className="aaa-slant-pill hidden items-center gap-1 bg-gradient-to-r from-[#ff2a1f] to-[#ff7a00] px-2.5 py-0.5 text-[11px] font-bold tracking-[0.16em] text-white sm:inline-flex">
          <Flame className="h-3 w-3" /> HOT
        </span>
        <span className="truncate sm:hidden">Daily FF MAX scrims &amp; cups</span>
        <span className="hidden truncate text-[#e2e8f0] sm:inline">
          Daily Free Fire MAX Scrims, Champion Rush &amp; Live Cups
        </span>
        <Link
          href="/tournaments"
          className="inline-flex shrink-0 items-center gap-1 text-[#00d2ff] transition hover:translate-x-0.5 hover:text-white"
        >
          <span className="sm:hidden">Enter</span>
          <span className="hidden sm:inline">Enter arena</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
