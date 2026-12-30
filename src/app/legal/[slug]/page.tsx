import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site-config";

const LEGAL_DOCS: Record<
  string,
  { title: string; updated: string; summary: string; sections: { heading: string; body: string }[] }
> = {
  terms: {
    title: "Terms of Service",
    updated: "December 2026",
    summary: `Governing terms for competitive play, accounts, and tournaments operated by ${SITE_CONFIG.legalEntity}.`,
    sections: [
      {
        heading: "1. Independent Esports Platform",
        body: `${SITE_CONFIG.gameDisclaimer} Users acknowledge that all trademarks and game assets remain the exclusive property of their respective owners.`,
      },
      {
        heading: "2. Eligibility & Account Integrity",
        body: "Players must enter their real In-Game Name (IGN), Free Fire UID, and contact details. Account sharing or playing under another player's ID leads to disqualification.",
      },
      {
        heading: "3. Direct Registration & Fair Play",
        body: "This website does not process online payments or wagering. Squad registration for tournaments and scrims is handled directly through player accounts, and event operations are managed by tournament admins.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy (India DPDP Act Aligned)",
    updated: "December 2026",
    summary: "How we collect, mask, store, and protect competitor data.",
    sections: [
      {
        heading: "1. Data Collected",
        body: "We collect account email, full name, mobile number, Free Fire IGN/UID, and team rosters. Passwords are hashed using memory-hard scrypt with per-user salts.",
      },
      {
        heading: "2. PII Masking & Security",
        body: "Emails and phone numbers are masked in UI displays and never exposed on public endpoints or live Server-Sent Event streams. Sessions use hardened HttpOnly cookies protected by CSRF tokens.",
      },
      {
        heading: "3. Third-Party Processors",
        body: "Live voice rooms use LiveKit Cloud and production data is stored in Supabase PostgreSQL.",
      },
    ],
  },
  "refund-policy": {
    title: "Cancellation & Rescheduling Policy",
    updated: "December 2026",
    summary: "Rules covering cancelled lobbies, rescheduled matches, and slot disqualifications.",
    sections: [
      {
        heading: "1. Event Cancelled by Organizer",
        body: "If a tournament or scrim is cancelled prior to Match 1 due to insufficient slots or technical failure, registered squads will be notified and moved to the next available lobby where possible.",
      },
      {
        heading: "2. Player No-Shows & Disqualifications",
        body: "Teams failing to check in before room lock, using banned emulators/cheats, or submitting invalid UIDs are disqualified and removed from the lobby.",
      },
      {
        heading: "3. Support",
        body: SITE_CONFIG.supportEmail
          ? `For scheduling or slot questions, contact ${SITE_CONFIG.supportEmail} with your squad name and tournament title.`
          : `For scheduling or slot questions, reach out via Instagram (@dragonhexesports) or your tournament lobby host chat.`,
      },
    ],
  },
  "anti-cheat": {
    title: "Fair Play & Anti-Cheat Rulebook",
    updated: "December 2026",
    summary: "Fair play rules for all lobbies.",
    sections: [
      {
        heading: "1. Mobile Devices Only",
        body: "Only touch-screen Android and iOS smartphones are permitted. Emulators (BlueStacks, LDPlayer, Nox), tablets/iPads, external triggers, macros, and rooted/jailbroken devices are strictly prohibited.",
      },
      {
        heading: "2. Prohibited Software & Exploits",
        body: "Aimbots, ESP, speed hacks, modified OBB files, GFX tools, texture packs, deliberate teaming across squads, and match-fixing trigger immediate permanent bans (with instant server session revocation).",
      },
      {
        heading: "3. POV Review & Disputes",
        body: "Observers may request screen-recorded POV footage within 15 minutes of match completion. Unresolved disputes should be raised through your squad captain inside the official voice briefing channel.",
      },
    ],
  },
  "licensing-compliance": {
    title: "Licensing, Regulatory & Tax Disclosure",
    updated: "December 2026",
    summary: "Transparency notice regarding Indian esports compliance, taxation, and IP licensing.",
    sections: [
      {
        heading: "1. PROG Act 2025 & Online Gaming Rules 2026",
        body: `Competitive esports tournaments operating in India must follow applicable regulations and strictly avoid real-money wagering mechanics. Reference: ${SITE_CONFIG.ogaiRegNo || "Pending registration"}. Verify operational structure with legal counsel before running commercial events.`,
      },
      {
        heading: "2. Direct Event Operations & Taxes",
        body: `This platform does not process online payments or automated payouts. Any off-platform prizes or sponsorships are handled directly by the organizer in accordance with applicable Indian tax rules. GSTIN: ${SITE_CONFIG.gstin || "Not configured"}.`,
      },
      {
        heading: "3. Publisher IP Disclaimer",
        body: "Commercial tournaments with brand sponsorships, large cash pools, or monetized broadcasts may require direct authorization from Garena's regional esports team. This site ships configured as an independent community platform.",
      },
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];
  if (!doc) return { title: "Legal Document" };
  return { title: doc.title, description: doc.summary };
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];
  if (!doc) notFound();

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] bg-[#fcfbfc] py-16">
        <div className="mx-auto max-w-[920px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ LEGAL · UPDATED {doc.updated} ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">{doc.title}</h1>
          <p className="mt-4 text-[18px] leading-[26px] text-[#74717a]">{doc.summary}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[920px] px-4 py-14 sm:px-6">
        <div className="divide-y divide-[#d1d0d3] border-y border-[#d1d0d3]">
          {doc.sections.map((s) => (
            <section key={s.heading} className="py-8">
              <h2 className="type-h4 text-[#18171d]">{s.heading}</h2>
              <p className="mt-3 text-[15px] leading-[24px] text-[#74717a]">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 border border-[#d1d0d3] bg-[#f2f1f5] p-6 text-[13px] leading-6 text-[#74717a]">
          Template notice: Have a qualified advocate and Chartered Accountant review and finalize
          these documents with your organization details before public launch.{" "}
          <Link href="/" className="text-[#7759c2] underline underline-offset-4">
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
