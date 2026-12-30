"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./brand-logo";
import { SITE_CONFIG } from "@/lib/site-config";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.endsWith("/overlay")) return null;

  return (
    <footer className="border-t border-white/12 bg-[#151821] text-[#f8fafc]">
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-5 md:gap-10">
          <div className="col-span-2 sm:col-span-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="h-8 w-8" inverted />
              <span className="font-display text-[22px] font-extrabold uppercase tracking-[0.04em] text-white">
                {SITE_CONFIG.shortName}
              </span>
            </div>
            <p className="mt-4 text-[14px] leading-6 text-[#b8c0d4]">
              Free Fire MAX tournaments, daily scrims, live points tables, and squad voice chat.
            </p>
            <p className="mt-4 font-mono text-[11px] uppercase text-[#8a94ad]">
              {SITE_CONFIG.location}
              {SITE_CONFIG.supportEmail ? ` · ${SITE_CONFIG.supportEmail}` : ""}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-[13px] font-medium">
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#f8fafc] underline underline-offset-4 hover:text-[#38bdf8]"
              >
                Instagram
              </a>
              <a
                href={SITE_CONFIG.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#f8fafc] underline underline-offset-4 hover:text-[#38bdf8]"
              >
                YouTube
              </a>
              {SITE_CONFIG.discordUrl && (
                <a
                  href={SITE_CONFIG.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#f8fafc] underline underline-offset-4 hover:text-[#38bdf8]"
                >
                  Discord
                </a>
              )}
            </div>
          </div>

          {[
            {
              title: "Competition",
              links: [
                { href: "/tournaments", label: "Tournaments" },
                { href: "/scrims", label: "Daily scrims" },
                { href: "/leaderboard", label: "Rankings" },
                { href: "/players", label: "Players & LFT" },
              ],
            },
            {
              title: "Play",
              links: [
                { href: "/live", label: "Live streams" },
                { href: "/voice", label: "Voice chat" },
                { href: "/about", label: "About & Cafe" },
                { href: "/news", label: "News" },
                { href: "/app", label: "Mobile web app" },
                { href: "/report", label: "Report issue" },
              ],
            },
            {
              title: "Portals",
              links: [
                { href: "/login", label: "Sign in" },
                { href: "/register", label: "Create account" },
                { href: "/dashboard", label: "Dashboard" },
                { href: "/admin", label: "Admin panel" },
              ],
            },
            {
              title: "Legal",
              links: [
                { href: "/legal/terms", label: "Terms of Service" },
                { href: "/legal/privacy", label: "Privacy Policy" },
                { href: "/legal/refund-policy", label: "Cancellation Policy" },
                { href: "/legal/anti-cheat", label: "Fair Play Rules" },
                { href: "/legal/licensing-compliance", label: "Compliance Notice" },
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <h3 className="text-[15px] font-bold text-white">{col.title}</h3>
              <ul className="mt-3.5 space-y-2.5 text-[14px] text-[#b8c0d4]">
                {col.links.map((item) => (
                  <li key={`${col.title}-${item.label}`}>
                    <Link href={item.href} className="transition hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-[13px] text-[#8a94ad] sm:flex-row sm:items-center">
          <p>{SITE_CONFIG.gameDisclaimer}</p>
          <p className="shrink-0">© {new Date().getFullYear()} {SITE_CONFIG.legalEntity}</p>
        </div>
      </div>
    </footer>
  );
}
