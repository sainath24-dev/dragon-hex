"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, ChevronRight, Download, MessageCircle, Mic, Smartphone } from "lucide-react";
import { PixelMosaic } from "@/components/pixel-mosaic";
import { useAuth } from "@/components/providers";
import { SITE_CONFIG } from "@/lib/site-config";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function AppCompanionPage() {
  const { pushToast } = useAuth();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [notifState, setNotifState] = useState<string>("default");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("Notification" in window) {
      setNotifState(Notification.permission);
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const installPwa = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        pushToast({ tone: "success", title: "App Installed" });
      }
      setDeferredPrompt(null);
    } else {
      pushToast({
        tone: "info",
        title: "Add to Home Screen",
        detail: "In Chrome or Safari menu, tap Add to Home Screen.",
      });
    }
  };

  const enableAlerts = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      pushToast({ tone: "error", title: "Notifications unsupported on this browser" });
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifState(perm);
    if (perm === "granted") {
      new Notification(`${SITE_CONFIG.shortName} Room ID Alerts Active`, {
        body: "You will be notified when Room ID & password are released.",
      });
      pushToast({ tone: "success", title: "Room ID Alerts Enabled" });
    }
  };

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      {/* Band 1 — Light Header Split */}
      <section className="border-b border-[#d1d0d3] py-16 sm:py-20">
        <div className="mx-auto grid max-w-[1170px] gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="type-eyebrow text-[#74717a]">[ MOBILE WEB APP ]</p>
            <h1 className="type-h1 mt-3 text-[#18171d]">
              Instant Room ID alerts on your phone.
            </h1>
            <p className="mt-4 max-w-[540px] text-[18px] leading-[26px] text-[#74717a]">
              Install {SITE_CONFIG.shortName} directly onto your Android or iOS home screen for
              lobby chat, voice channels, and instant Room ID alerts — zero APK downloads.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button type="button" onClick={installPwa} className="btn-primary">
                <Download className="h-4 w-4" />
                Install web app
              </button>
              <button type="button" onClick={enableAlerts} className="btn-outline">
                <Bell className="h-4 w-4" />
                {notifState === "granted" ? "Alerts enabled" : "Enable alerts"}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-[#d1d0d3] bg-[#fcfbfc]">
              <div className="dither-card-header flex items-center justify-between px-6 py-5 text-[#fcfbfc]">
                <Smartphone className="h-7 w-7" strokeWidth={1.75} />
                <span className="font-mono text-[11px] uppercase tracking-[0.2em]">
                  [ PWA · IOS / ANDROID ]
                </span>
              </div>
              <div className="p-6">
                <p className="type-h4 text-[#18171d]">Built for match drop</p>
                <ul className="mt-4 space-y-3 text-[14px] text-[#18171d]">
                  <li className="flex items-center gap-2.5 border-b border-[#e8e7eb] pb-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7759c2]" />
                    Instant Room ID &amp; password push alerts
                  </li>
                  <li className="flex items-center gap-2.5 border-b border-[#e8e7eb] pb-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7759c2]" />
                    Live Find Team &amp; Custom IDP channels
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7759c2]" />
                    Duo / Trio / Squad voice rooms inside the app
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2 — Dark Graphite 3-Step Setup */}
      <section className="relative bg-[#18171d] py-20 text-[#fcfbfc]">
        <div className="pointer-events-none absolute right-0 top-0 opacity-85">
          <PixelMosaic variant="dark" align="right" />
        </div>
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#a2a1a6]">[ INSTALL STEPS ]</p>
          <h2 className="type-h2 mt-2 text-[#fcfbfc]">Setup takes 10 seconds</h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "Open in Chrome or Safari",
                body: "Visit this site on your Android phone (Chrome) or iPhone (Safari).",
              },
              {
                num: "02",
                title: "Tap Install / Add to Home",
                body: "Click Install web app above or use your browser menu → Add to Home Screen.",
              },
              {
                num: "03",
                title: "Turn on alerts",
                body: "Allow notifications to receive Room IDs, scrim pings, and lobby chat updates.",
              },
            ].map((item) => (
              <div
                key={item.num}
                className="flex min-h-[200px] flex-col justify-between border border-[#45424d] bg-[#18171d] p-6"
              >
                <span className="brand-gradient-text font-mono text-[22px] font-medium">
                  {item.num}
                </span>
                <div>
                  <h3 className="type-h4 text-[#f7f7f5]">{item.title}</h3>
                  <p className="mt-2 text-[14px] leading-[22px] text-[#a2a1a6]">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3 — Light Community Cards & Closing Banner */}
      <section className="mx-auto max-w-[1170px] space-y-8 px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <a
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-[#d1d0d3] bg-[#fcfbfc] p-8 transition hover:border-[#18171d]"
          >
            <MessageCircle className="h-6 w-6 text-[#fc6d26]" strokeWidth={1.75} />
            <h2 className="type-h4 mt-4 text-[#18171d]">Instagram (@dragonhexesports)</h2>
            <p className="mt-2 text-[14px] leading-[22px] text-[#74717a]">
              Tournament announcements, scrim posters, schedules, and live highlights.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-[14px] font-[500] text-[#7759c2] underline underline-offset-4">
              Follow on Instagram <ChevronRight className="h-4 w-4" />
            </span>
          </a>

          <a
            href={SITE_CONFIG.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-[#d1d0d3] bg-[#fcfbfc] p-8 transition hover:border-[#18171d]"
          >
            <MessageCircle className="h-6 w-6 text-[#fc6d26]" strokeWidth={1.75} />
            <h2 className="type-h4 mt-4 text-[#18171d]">YouTube (@DragonHexESports)</h2>
            <p className="mt-2 text-[14px] leading-[22px] text-[#74717a]">
              Watch official DragonHex Esports live streams, finals, and match replays.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-[14px] font-[500] text-[#7759c2] underline underline-offset-4">
              Open YouTube <ChevronRight className="h-4 w-4" />
            </span>
          </a>
        </div>

        <div className="flex flex-col justify-between gap-6 bg-[#18171d] p-8 text-[#fcfbfc] md:flex-row md:items-center md:p-10">
          <div>
            <p className="type-eyebrow-sm text-[#a2a1a6]">[ VOICE SERVER ]</p>
            <h2 className="type-h4 mt-2 text-[#fcfbfc]">
              Jump into Find Team Voice or create your own Duo / Trio / Squad room.
            </h2>
          </div>
          <Link href="/voice" className="btn-banner-square shrink-0">
            <Mic className="h-4 w-4" /> Open voice server
          </Link>
        </div>
      </section>
    </div>
  );
}
