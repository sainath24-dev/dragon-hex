"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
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
    <header className="sticky top-0 z-50 h-[68px] border-b border-white/12 bg-[#11131a]/92 text-[#f8fafc] backdrop-blur-lg">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8" inverted />
            <span className="font-display text-[24px] font-extrabold uppercase tracking-[0.04em] text-white">
              {SITE_CONFIG.shortName}
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[14px] font-medium transition-colors ${
                    active ? "text-white" : "text-[#b8c0d4] hover:text-white"
                  }`}
                >
                  {item.liveDot && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d2e] animate-live-dot" />
                  )}
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="navActiveBar"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-x-3 -bottom-[14px] h-[2px] rounded-full bg-[#ff4d2e]"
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
                <Link href="/admin" className="btn-outline-dark !h-[38px] !px-4 !text-[13px]">
                  Admin
                </Link>
              )}
              <Link href="/dashboard" className="btn-primary !h-[38px] !px-4 !text-[13px]">
                {user.ign}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="px-2 py-2 text-[14px] font-medium text-[#b8c0d4] transition hover:text-white"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3 py-2 text-[14px] font-medium text-[#d4d9e6] transition hover:text-white"
              >
                Sign in
              </Link>
              <Link href="/register" className="btn-primary !h-[40px] !px-5 !text-[14px]">
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg border border-white/18 bg-[#1c202c] p-2 text-white transition hover:border-white/40 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="max-h-[calc(100vh-68px)] overflow-y-auto border-b border-white/14 bg-[#151821] px-4 py-4 shadow-xl lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between border-b border-white/10 py-3 text-[16px] font-medium ${
                      active ? "text-[#38bdf8]" : "text-[#e2e8f0]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.liveDot && (
                        <span className="h-2 w-2 rounded-full bg-[#ff4d2e] animate-live-dot" />
                      )}
                      {item.label}
                    </span>
                  </Link>
                );
              })}
              <div className="mt-4 flex flex-col gap-2.5">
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
                        Admin panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={logout}
                      className="py-2 text-sm text-[#b8c0d4]"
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
                      Create account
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
