"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

export function AnnouncementBar() {
  const pathname = usePathname();
  if (pathname?.endsWith("/overlay")) return null;

  return (
    <div className="flex min-h-[40px] items-center justify-center border-b border-white/10 bg-[#181c26] px-4 py-1.5 text-[#f8fafc] sm:h-[42px] sm:py-0">
      <div className="mx-auto flex max-w-[1200px] items-center justify-center gap-2.5 text-center text-[13px] font-medium">
        <span className="hidden rounded-full bg-[#ff4d2e] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white sm:inline-flex">
          New
        </span>
        <span className="truncate text-[#e2e8f0] sm:hidden">Daily FF MAX scrims &amp; cups</span>
        <span className="hidden truncate text-[#e2e8f0] sm:inline">
          Daily Free Fire MAX scrims, Champion Rush &amp; live tournaments
        </span>
        <Link
          href="/tournaments"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#38bdf8] transition hover:text-white"
        >
          <span>View</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
