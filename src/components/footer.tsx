"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./brand-logo";
import { SITE_CONFIG } from "@/lib/site-config";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.endsWith("/overlay")) return null;

  return (
    <footer className="bg-[#18171d] text-[#fcfbfc]">
      <div className="mx-auto max-w-[1170px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-5 md:gap-10">
          <div className="col-span-2 sm:col-span-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="h-7 w-7" inverted />
              <span className="text-[18px] font-[660] tracking-[-0.02em] text-[#fcfbfc]">
                {SITE_CONFIG.shortName}
              </span>
            </div>
            <p className="mt-4 text-[14px] leading-[22px] text-[#a2a1a6]">
              Free Fire MAX tournaments, daily scrims, live points tables, and voice chat.
            </p>
            <p className="mt-4 font-mono text-[12px] uppercase text-[#a2a1a6]">
              {SITE_CONFIG.location}
              {SITE_CONFIG.supportEmail ? ` · ${SITE_CONFIG.supportEmail}` : ""}
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-[13px] font-[500]">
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
            <h3 className="text-[18px] font-[660] leading-7 text-[#fcfbfc]">Competition</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#a2a1a6]">
              <li><Link href="/tournaments" className="hover:text-[#fcfbfc]">Tournaments</Link></li>
              <li><Link href="/scrims" className="hover:text-[#fcfbfc]">Daily scrims</Link></li>
              <li><Link href="/leaderboard" className="hover:text-[#fcfbfc]">Rankings</Link></li>
              <li><Link href="/players" className="hover:text-[#fcfbfc]">Players &amp; LFT</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[18px] font-[660] leading-7 text-[#fcfbfc]">Play</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#a2a1a6]">
              <li><Link href="/live" className="hover:text-[#fcfbfc]">Live streams</Link></li>
              <li><Link href="/voice" className="hover:text-[#fcfbfc]">Voice chat</Link></li>
              <li><Link href="/about" className="hover:text-[#fcfbfc]">About &amp; Cafe</Link></li>
              <li><Link href="/news" className="hover:text-[#fcfbfc]">News</Link></li>
              <li><Link href="/app" className="hover:text-[#fcfbfc]">Mobile web app</Link></li>
              <li><Link href="/report" className="hover:text-[#fcfbfc]">Report issue</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[18px] font-[660] leading-7 text-[#fcfbfc]">Portals</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#a2a1a6]">
              <li><Link href="/login" className="hover:text-[#fcfbfc]">Sign in</Link></li>
              <li><Link href="/register" className="hover:text-[#fcfbfc]">Create account</Link></li>
              <li><Link href="/dashboard" className="hover:text-[#fcfbfc]">Dashboard</Link></li>
              <li><Link href="/admin" className="hover:text-[#fcfbfc]">Admin panel</Link></li>
              <li><Link href="/app" className="hover:text-[#fcfbfc]">Mobile web app</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[18px] font-[660] leading-7 text-[#fcfbfc]">Legal</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-[#a2a1a6]">
              <li><Link href="/legal/terms" className="hover:text-[#fcfbfc]">Terms of Service</Link></li>
              <li><Link href="/legal/privacy" className="hover:text-[#fcfbfc]">Privacy Policy</Link></li>
              <li><Link href="/legal/refund-policy" className="hover:text-[#fcfbfc]">Cancellation Policy</Link></li>
              <li><Link href="/legal/anti-cheat" className="hover:text-[#fcfbfc]">Fair Play Rules</Link></li>
              <li><Link href="/legal/licensing-compliance" className="hover:text-[#fcfbfc]">Compliance Notice</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-14 border-t border-[#45424d] pt-6 text-[13px] leading-[22px] text-[#a2a1a6]">
          <p>{SITE_CONFIG.gameDisclaimer}</p>
          <p className="mt-2">
            © {new Date().getFullYear()} {SITE_CONFIG.legalEntity}. Free Fire tournaments &amp; scrims.
          </p>
        </div>
      </div>
    </footer>
  );
}
