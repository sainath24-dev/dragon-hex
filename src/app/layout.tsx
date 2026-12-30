import type { Metadata, Viewport } from "next";
import { MotionConfig } from "framer-motion";
import { TopScrollRail } from "@/components/aaa-fx";
import { AnnouncementBar } from "@/components/announcement-bar";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { AppProviders } from "@/components/providers";
import { SITE_CONFIG } from "@/lib/site-config";
import { formatSafeJsonLd } from "@/lib/security";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#08080c",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.domain),
  title: {
    default: `${SITE_CONFIG.brandName} — Free Fire Tournaments, Scrims & Live Points Table`,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description: SITE_CONFIG.description,
  keywords: [
    "Free Fire tournaments India",
    "Free Fire MAX daily scrims",
    "Free Fire live points table",
    "FFWS scoring system",
    "Indian esports organization",
    "mobile esports broadcast",
    "squad voice chat tournament",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_CONFIG.brandName,
    title: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.description,
    images: [{ url: "/images/dragonhex-logo.jpg", width: 1024, height: 1024, alt: SITE_CONFIG.brandName }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_CONFIG.brandName} — Free Fire Esports`,
    description: SITE_CONFIG.description,
    images: ["/images/dragonhex-logo.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    name: SITE_CONFIG.brandName,
    url: SITE_CONFIG.domain,
    logo: `${SITE_CONFIG.domain}/images/dragonhex-logo.jpg`,
    sport: "Esports (Free Fire MAX)",
    sameAs: [SITE_CONFIG.youtubeUrl, SITE_CONFIG.instagramUrl, SITE_CONFIG.discordUrl].filter(Boolean),
  };

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400..700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#08080c] text-[#f4f5f8] antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: formatSafeJsonLd(orgJsonLd) }}
        />
        <MotionConfig reducedMotion="user">
          <AppProviders>
            <TopScrollRail />
            <AnnouncementBar />
            <Navbar />
            <main className="min-h-[calc(100vh-4rem)]">{children}</main>
            <Footer />
          </AppProviders>
        </MotionConfig>
      </body>
    </html>
  );
}
