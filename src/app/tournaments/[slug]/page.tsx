import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TournamentDetailClient } from "@/components/tournament-detail-client";
import { SITE_CONFIG } from "@/lib/site-config";
import { formatSafeJsonLd } from "@/lib/security";
import { getTournamentStandings, readDb, stripPrivateTournamentFields } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const t = (await readDb()).tournaments.find((x) => x.slug === slug);
  if (!t) return { title: "Tournament Not Found" };
  return {
    title: `${t.title} — Prize Pool ₹${t.prizePoolInr.toLocaleString("en-IN")}`,
    description: t.subtitle,
    openGraph: {
      title: `${t.title} | ${SITE_CONFIG.brandName}`,
      description: t.subtitle,
      images: [t.coverImage],
    },
  };
}

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readDb();
  const t = db.tournaments.find((x) => x.slug === slug);
  if (!t) notFound();

  const publicData = stripPrivateTournamentFields(t);
  const standings = getTournamentStandings(db, t);
  const registeredTeams = db.teams
    .filter((team) => t.registeredTeamIds.includes(team.id))
    .map((team) => ({
      id: team.id,
      name: team.name,
      tag: team.tag,
      logoAccent: team.logoAccent,
      region: team.region,
    }));

  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: t.title,
    description: t.subtitle,
    startDate: t.startAt,
    endDate: t.endAt,
    eventStatus:
      t.status === "CANCELLED"
        ? "https://schema.org/EventCancelled"
        : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: `${SITE_CONFIG.domain}/tournaments/${t.slug}` },
    organizer: { "@type": "SportsOrganization", name: SITE_CONFIG.brandName, url: SITE_CONFIG.domain },
    offers: {
      "@type": "Offer",
      price: t.entryFeeInr,
      priceCurrency: "INR",
      availability:
        t.registeredTeamIds.length < t.maxSlots
          ? "https://schema.org/InStock"
          : "https://schema.org/SoldOut",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: formatSafeJsonLd(eventJsonLd) }}
      />
      <TournamentDetailClient
        tournament={{
          ...publicData,
          registeredCount: t.registeredTeamIds.length,
          stages: t.stages,
        }}
        initialTeams={registeredTeams}
        initialStandings={standings}
      />
    </>
  );
}
