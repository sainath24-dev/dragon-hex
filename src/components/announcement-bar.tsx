"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

export function AnnouncementBar() {
  const pathname = usePathname();
  if (pathname?.endsWith("/overlay")) return null;

  return (
    <div
      className="relative flex min-h-[44px] items-center justify-center overflow-hidden bg-[#35333b] px-3 py-2 text-[#fcfbfc] sm:h-[52px] sm:px-4 sm:py-0"
      style={{
        backgroundImage:
          "linear-gradient(90deg, rgba(119,89,194,0.28) 0%, rgba(229,60,151,0.24) 50%, rgba(252,109,38,0.26) 100%), radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 8px 8px",
      }}
    >
      <div className="mx-auto flex max-w-[1170px] items-center justify-center gap-2 text-center text-[13px] font-[660] leading-5 sm:gap-3 sm:text-[16px]">
        <span className="hidden rounded-full bg-[#fcdfd2] px-2.5 py-0.5 text-[12px] font-[660] text-[#18171d] sm:inline-flex">
          New
        </span>
        <span className="truncate sm:hidden">Daily FF MAX scrims &amp; cups</span>
        <span className="hidden truncate sm:inline">
          Daily Free Fire MAX scrims &amp; tournaments — register your squad directly
        </span>
        <Link
          href="/tournaments"
          className="inline-flex shrink-0 items-center gap-1 underline underline-offset-4 transition-opacity hover:opacity-80"
        >
          <span className="sm:hidden">View</span>
          <span className="hidden sm:inline">View tournaments</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
