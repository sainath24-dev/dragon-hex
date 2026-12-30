"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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

  const isOverlay = pathname === "/";
  const isStaff =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "SCORER";

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors ${
        isOverlay
          ? "h-[69px] border-white/10 bg-[#18171d]/85 text-[#fcfbfc] backdrop-blur-[10px]"
          : "h-[68px] border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d]"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1170px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo className="h-7 w-7" inverted={isOverlay} />
            <span className="text-[18px] font-[660] tracking-[-0.02em]">
              {SITE_CONFIG.shortName}
            </span>
          </Link>

          <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap py-1 text-[15px] leading-6 transition-colors ${
                    isOverlay
                      ? active
                        ? "font-[600] text-[#fcfbfc]"
                        : "text-[#a2a1a6] hover:text-[#fcfbfc]"
                      : active
                      ? "font-[600] text-[#18171d]"
                      : "text-[#74717a] hover:text-[#18171d]"
                  }`}
                >
                  {item.liveDot && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#e53c97] animate-live-dot" />
                  )}
                  {item.label}
                  {active && (
                    <span
                      className={`absolute inset-x-0 -bottom-[18px] h-[3px] ${
                        isOverlay ? "bg-[#fcfbfc]" : "bg-[#7225ba]"
                      }`}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          {user ? (
            <>
              {isStaff && (
                <Link
                  href="/admin"
                  className={`whitespace-nowrap rounded-[4px] border px-3 py-2 text-[14px] font-[600] transition ${
                    isOverlay
                      ? "border-[#45424d] text-[#fcfbfc] hover:border-[#fcfbfc]"
                      : "border-[#d1d0d3] text-[#18171d] hover:bg-[#f2f1f5]"
                  }`}
                >
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className={
                  isOverlay
                    ? "btn-primary-inverse !h-[40px] whitespace-nowrap !px-4 !text-[14px]"
                    : "btn-primary !h-[40px] whitespace-nowrap !px-4 !text-[14px]"
                }
              >
                {user.ign}
              </Link>
              <button
                type="button"
                onClick={logout}
                className={`whitespace-nowrap rounded-[4px] px-2.5 py-2 text-[14px] transition ${
                  isOverlay
                    ? "text-[#a2a1a6] hover:bg-white/10 hover:text-[#fcfbfc]"
                    : "text-[#74717a] hover:text-[#18171d]"
                }`}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={`whitespace-nowrap rounded-[4px] px-3 py-2 text-[14px] font-[500] transition ${
                  isOverlay
                    ? "text-[#fcfbfc] hover:bg-white/10"
                    : "text-[#74717a] hover:text-[#18171d]"
                }`}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className={
                  isOverlay
                    ? "btn-primary-inverse !h-[40px] whitespace-nowrap !px-4 !text-[14px]"
                    : "btn-primary !h-[40px] whitespace-nowrap !px-4 !text-[14px]"
                }
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className={`rounded-[4px] border p-2 lg:hidden ${
            isOverlay
              ? "border-[#45424d] text-[#fcfbfc]"
              : "border-[#d1d0d3] text-[#18171d]"
          }`}
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div
          className={`max-h-[calc(100vh-68px)] overflow-y-auto border-t px-4 py-4 shadow-lg lg:hidden ${
            isOverlay
              ? "border-[#45424d] bg-[#18171d] text-[#fcfbfc]"
              : "border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d]"
          }`}
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between border-b py-3 text-[16px] ${
                  isOverlay ? "border-[#45424d]" : "border-[#e8e7eb]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {item.liveDot && (
                    <span className="h-2 w-2 rounded-full bg-[#e53c97] animate-live-dot" />
                  )}
                  {item.label}
                </span>
              </Link>
            ))}
            <div className="mt-4 flex flex-col gap-2">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className={isOverlay ? "btn-primary-inverse w-full" : "btn-primary w-full"}
                  >
                    Dashboard ({user.ign})
                  </Link>
                  {isStaff && (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className={isOverlay ? "btn-outline-dark w-full" : "btn-outline w-full"}
                    >
                      Admin panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={logout}
                    className={`py-2.5 text-sm ${
                      isOverlay ? "text-[#a2a1a6]" : "text-[#74717a]"
                    }`}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    onClick={() => setOpen(false)}
                    className={isOverlay ? "btn-primary-inverse w-full" : "btn-primary w-full"}
                  >
                    Create account
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className={isOverlay ? "btn-outline-dark w-full" : "btn-outline w-full"}
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
