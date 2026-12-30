"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./brand-logo";
import { SITE_CONFIG } from "@/lib/site-config";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.endsWith("/overlay")) return null;

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#060609] text-[#f4f5f8]">
      {/* Signature crimson-gold-cyan top energy line */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full"
        style={{
          backgroundImage:
            "linear-gradient(90deg, #ff3b1f 0%, #ffc107 50%, #00d2ff 100%)",
        }}
      />

      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 sm:py-16">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-5 md:gap-10">
          <div className="col-span-2 sm:col-span-3 md:col-span-1">
            <div className="flex items-center gap-3">
              <BrandLogo className="h-8 w-8" inverted />
              <div>
                <span className="block font-display text-[22px] font-black uppercase tracking-[0.06em] text-white">
                  {SITE_CONFIG.shortName}
                </span>
                <span className="block font-hud text-[9px] font-bold uppercase tracking-[0.26em] text-[#00d2ff]">
                  ESPORTS ARENA
                </span>
              </div>
            </div>
            <p className="mt-4 text-[14px] leading-6 text-[#9aa0b4]">
              Free Fire MAX tournaments, daily scrims, live points tables, and squad voice chat.
            </p>
            <p className="mt-4 font-mono text-[11px] uppercase text-[#6b7280]">
              {SITE_CONFIG.location}
              {SITE_CONFIG.supportEmail ? ` · ${SITE_CONFIG.supportEmail}` : ""}
            </p>
            <div className="mt-4 flex flex-wrap gap-3 font-hud text-[13px] font-bold uppercase tracking-[0.12em]">
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#e2e8f0] transition hover:text-[#ff6a00]"
              >
                Instagram
              </a>
              <a
                href={SITE_CONFIG.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#e2e8f0] transition hover:text-[#ff3b1f]"
              >
                YouTube
              </a>
              {SITE_CONFIG.discordUrl && (
                <a
                  href={SITE_CONFIG.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#e2e8f0] transition hover:text-[#00d2ff]"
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
              <h3 className="font-display text-[20px] font-extrabold uppercase tracking-[0.06em] text-white">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-[#9aa0b4]">
                {col.links.map((item) => (
                  <li key={`${col.title}-${item.label}`}>
                    <Link href={item.href} className="transition hover:text-[#00d2ff]">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-[12px] leading-5 text-[#6b7280] sm:flex-row sm:items-center">
          <p>{SITE_CONFIG.gameDisclaimer}</p>
          <p className="shrink-0 font-mono uppercase">
            © {new Date().getFullYear()} {SITE_CONFIG.legalEntity}
          </p>
        </div>
      </div>
    </footer>
  );
}
