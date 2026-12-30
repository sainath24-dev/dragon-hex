"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./brand-logo";
import { SITE_CONFIG } from "@/lib/site-config";

export function Footer() {
  const pathname = usePathname();
  // Hide footer on OBS overlays and full-screen Discord voice app
  if (pathname?.endsWith("/overlay") || pathname === "/voice") return null;

  return (
    <footer className="border-t border-[#45424d] bg-[#18171d] text-[#fcfbfc]">
      <div className="mx-auto max-w-[1170px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] lg:gap-10">
          {/* Brand Block */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandLogo className="h-7 w-7" inverted />
              <span className="text-[18px] font-[660] tracking-[-0.02em] text-[#fcfbfc]">
                {SITE_CONFIG.shortName}
              </span>
            </Link>
            <p className="mt-3 max-w-[260px] text-[14px] leading-[22px] text-[#a2a1a6]">
              Free Fire MAX tournaments, daily scrims, live points tables, and voice chat.
            </p>
            <p className="mt-3 font-mono text-[11px] uppercase text-[#a2a1a6]">
              {SITE_CONFIG.location}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-[13px] font-[500]">
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#fcfbfc] underline underline-offset-4 hover:text-[#fcdfd2]"
              >
                Instagram
              </a>
              <a
                href={SITE_CONFIG.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#fcfbfc] underline underline-offset-4 hover:text-[#fcdfd2]"
              >
                YouTube
              </a>
              {SITE_CONFIG.discordUrl && (
                <a
                  href={SITE_CONFIG.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#fcfbfc] underline underline-offset-4 hover:text-[#fcdfd2]"
                >
                  Discord
                </a>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-[14px] font-[660] uppercase tracking-wider text-[#fcfbfc]">
              Events
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#a2a1a6]">
              <li><Link href="/tournaments" className="hover:text-[#fcfbfc]">Tournaments</Link></li>
              <li><Link href="/scrims" className="hover:text-[#fcfbfc]">Daily Scrims</Link></li>
              <li><Link href="/leaderboard" className="hover:text-[#fcfbfc]">Rankings</Link></li>
              <li><Link href="/live" className="hover:text-[#fcfbfc]">Live Matches</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[14px] font-[660] uppercase tracking-wider text-[#fcfbfc]">
              Community
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#a2a1a6]">
              <li><Link href="/voice" className="hover:text-[#fcfbfc]">Voice Server</Link></li>
              <li><Link href="/players" className="hover:text-[#fcfbfc]">Players &amp; LFT</Link></li>
              <li><Link href="/news" className="hover:text-[#fcfbfc]">News</Link></li>
              <li><Link href="/about" className="hover:text-[#fcfbfc]">About &amp; Cafe</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[14px] font-[660] uppercase tracking-wider text-[#fcfbfc]">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#a2a1a6]">
              <li><Link href="/login" className="hover:text-[#fcfbfc]">Sign in</Link></li>
              <li><Link href="/register" className="hover:text-[#fcfbfc]">Sign up</Link></li>
              <li><Link href="/dashboard" className="hover:text-[#fcfbfc]">Dashboard</Link></li>
              <li><Link href="/report" className="hover:text-[#fcfbfc]">Report Issue</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[14px] font-[660] uppercase tracking-wider text-[#fcfbfc]">
              Rules &amp; App
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#a2a1a6]">
              <li><Link href="/app" className="hover:text-[#fcfbfc]">Mobile App</Link></li>
              <li><Link href="/admin" className="hover:text-[#fcfbfc]">Admin Panel</Link></li>
              <li><Link href="/legal/terms" className="hover:text-[#fcfbfc]">Terms &amp; Privacy</Link></li>
              <li><Link href="/legal/anti-cheat" className="hover:text-[#fcfbfc]">Fair Play Rules</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-2 border-t border-[#45424d] pt-6 text-[13px] leading-[22px] text-[#a2a1a6] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {SITE_CONFIG.legalEntity}.</p>
          <p className="text-[12px] text-[#74717a]">{SITE_CONFIG.gameDisclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
