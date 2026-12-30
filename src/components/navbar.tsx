"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Shield, X } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { useAuth } from "./providers";
import { SITE_CONFIG } from "@/lib/site-config";

const NAV_LINKS = [
  { href: "/tournaments", label: "Tournaments" },
  { href: "/scrims", label: "Scrims" },
  { href: "/leaderboard", label: "Rankings" },
  { href: "/live", label: "Live", liveDot: true },
  { href: "/voice", label: "Voice" },
  { href: "/news", label: "News" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  if (pathname?.endsWith("/overlay")) return null;

  const isStaff =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "SCORER";

  return (
    <header className="sticky top-0 z-50 h-[70px] border-b border-white/10 bg-[#08080c]/82 text-[#f4f5f8] backdrop-blur-xl">
      {/* Subtle bottom fire-to-ice accent line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(255,59,31,0) 0%, rgba(255,59,31,0.75) 28%, rgba(255,193,7,0.4) 50%, rgba(0,210,255,0.75) 72%, rgba(0,210,255,0) 100%)",
        }}
      />

      <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-9">
          <Link href="/" className="group flex items-center gap-3">
            <div className="relative">
              <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-[#ff3b1f]/40 to-[#00d2ff]/40 opacity-0 blur transition-opacity duration-300 group-hover:opacity-100" />
              <BrandLogo className="relative h-8 w-8" inverted />
            </div>
            <div className="leading-none">
              <span className="block font-display text-[23px] font-black uppercase tracking-[0.06em] text-white">
                {SITE_CONFIG.shortName}
              </span>
              <span className="block font-hud text-[9px] font-bold uppercase tracking-[0.26em] text-[#00d2ff]">
                ESPORTS ARENA
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-[14px] font-bold uppercase tracking-[0.14em] transition-colors ${
                    active ? "text-white" : "text-[#9aa0b4] hover:text-white"
                  }`}
                >
                  {item.liveDot && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#ff3b1f] animate-live-dot" />
                  )}
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="navActiveBar"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-x-3 -bottom-[17px] h-[3px] bg-gradient-to-r from-[#ff3b1f] via-[#ffc107] to-[#00d2ff]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              {isStaff && (
                <Link
                  href="/admin"
                  className="btn-outline-dark !h-[40px] !px-4 !text-[12px]"
                >
                  <Shield className="h-3.5 w-3.5 text-[#00d2ff]" />
                  Admin
                </Link>
              )}
              <Link href="/dashboard" className="btn-primary !h-[40px] !px-5 !text-[13px]">
                {user.ign}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="px-2.5 py-2 font-hud text-[13px] font-bold uppercase tracking-[0.12em] text-[#9aa0b4] transition hover:text-white"
              >
                Exit
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-2 font-hud text-[13px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] transition hover:text-[#00d2ff]"
              >
                Sign in
              </Link>
              <Link href="/register" className="btn-primary !h-[42px] !px-5 !text-[13px]">
                Join Arena
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="aaa-chamfer-sm border border-white/20 bg-[#12131d] p-2.5 text-white transition hover:border-[#00d2ff] lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="max-h-[calc(100vh-70px)] overflow-y-auto border-b border-white/15 bg-[#0a0b12]/98 px-4 py-5 shadow-2xl backdrop-blur-xl lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between border-b border-white/10 py-3 font-display text-[22px] font-extrabold uppercase tracking-[0.06em] ${
                      active ? "text-[#00d2ff]" : "text-[#e2e8f0]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {item.liveDot && (
                        <span className="h-2 w-2 rounded-full bg-[#ff3b1f] animate-live-dot" />
                      )}
                      {item.label}
                    </span>
                  </Link>
                );
              })}

              <div className="mt-5 flex flex-col gap-2.5">
                {user ? (
                  <>
                    <Link
                      href="/dashboard"
                      onClick={() => setOpen(false)}
                      className="btn-primary w-full"
                    >
                      Dashboard ({user.ign})
                    </Link>
                    {isStaff && (
                      <Link
                        href="/admin"
                        onClick={() => setOpen(false)}
                        className="btn-outline-dark w-full"
                      >
                        Admin Panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={logout}
                      className="py-2 font-hud text-[13px] font-bold uppercase tracking-[0.14em] text-[#9aa0b4]"
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/register"
                      onClick={() => setOpen(false)}
                      className="btn-primary w-full"
                    >
                      Join Arena
                    </Link>
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="btn-outline-dark w-full"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
