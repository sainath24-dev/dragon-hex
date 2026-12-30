import Link from "next/link";
import { ArrowRight, ChevronRight, Mic, Radio, ShieldCheck, Trophy } from "lucide-react";
import { HeroStage } from "@/components/hero-stage";
import { LivePointsTable } from "@/components/live-points-table";
import { PixelMosaic } from "@/components/pixel-mosaic";
import { CinematicReveal } from "@/components/reveal";
import { TournamentCard } from "@/components/tournament-card";
import { formatInr } from "@/lib/client-api";
import { OFFICIAL_FFWS_PRESET } from "@/lib/scoring";
import { getTournamentStandings, readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDb();
  const liveTournament = db.tournaments.find((t) => t.isLive || t.status === "LIVE") ?? db.tournaments[0];
  const liveStandings = liveTournament ? getTournamentStandings(db, liveTournament) : [];
  const totalPrizeInr = db.tournaments.reduce((sum, t) => sum + t.prizePoolInr, 0);
  const playerCount = db.users.filter((u) => !u.banned && (u.role === "PLAYER" || u.role === "CAPTAIN")).length;
  const featuredPlayers = db.users
    .filter((u) => (u.role === "PLAYER" || u.role === "CAPTAIN") && !u.banned)
    .slice(0, 4);

  const placementEntries = Object.entries(OFFICIAL_FFWS_PRESET.placement).map(([place, pts]) => ({
    place: Number(place),
    pts,
  }));

  return (
    <div>
      {/* BAND 1 — DARK GRAPHITE HERO */}
      <HeroStage
        liveSlug={liveTournament?.slug}
        liveTitle={liveTournament?.title}
        liveMatchNumber={liveTournament?.activeMatchNumber}
        liveNow={Boolean(liveTournament?.isLive)}
      />

      {/* BAND 2 — PAPER WHITE FEATURE GRID */}
      <section className="relative bg-[#fcfbfc] py-14 text-[#18171d] sm:py-24 lg:py-28">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <CinematicReveal>
            <p className="type-eyebrow text-[#74717a]">[ PLATFORM ]</p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
              <h2 className="type-h1 max-w-[700px] text-[#18171d]">
                Play. Track. Win.
              </h2>
              <Link
                href="/tournaments"
                className="text-[16px] font-[500] text-[#7759c2] underline underline-offset-4 hover:opacity-80"
              >
                Show all tournaments
              </Link>
            </div>
          </CinematicReveal>

          {/* Two-up square feature cards with halftone dither headers */}
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <CinematicReveal>
              <article className="flex h-full flex-col border border-[#d1d0d3] bg-[#fcfbfc]">
                <div className="dither-card-header flex h-[220px] flex-col justify-between p-6 text-[#fcfbfc]">
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[#fcfbfc]/80">
                    <span>[ LIVE TABLE ]</span>
                    <span>12 TEAMS</span>
                  </div>
                  <div className="border border-white/15 bg-[#18171d]/90 p-4 font-mono text-[12px]">
                    <div className="flex justify-between border-b border-[#45424d] pb-2 text-[#a2a1a6]">
                      <span>RANK</span>
                      <span>PLACE + KILLS</span>
                      <span>PTS</span>
                    </div>
                    <div className="mt-2 flex justify-between text-[#fcfbfc]">
                      <span>01</span>
                      <span>12 + Kills</span>
                      <span className="brand-gradient-text font-medium">AUTO</span>
                    </div>
                    <div className="mt-1 flex justify-between text-[#a2a1a6]">
                      <span>02</span>
                      <span>9 + Kills</span>
                      <span>LIVE</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-8">
                  <p className="type-eyebrow-sm text-[#74717a]">[ LIVE STANDINGS ]</p>
                  <h3 className="type-h3 mt-2 text-[#18171d]">
                    Live points table
                  </h3>
                  <p className="mt-3 text-[15px] leading-6 text-[#74717a]">
                    Points update after every match with auto tiebreakers.
                  </p>
                  <div className="mt-auto pt-6">
                    <Link href="/live" className="btn-tertiary">
                      <span>Open live hub</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            </CinematicReveal>

            <CinematicReveal delay={0.08}>
              <article className="flex h-full flex-col border border-[#d1d0d3] bg-[#fcfbfc]">
                <div className="dither-card-header flex h-[220px] flex-col justify-between p-6 text-[#fcfbfc]">
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[#fcfbfc]/80">
                    <span>[ SCRIMS ]</span>
                    <span>OPEN SLOTS</span>
                  </div>
                  <div className="border border-white/15 bg-[#18171d]/90 p-4 font-mono text-[12px]">
                    <div className="flex items-center justify-between text-[#fcfbfc]">
                      <span>SQUAD SIGN-UP</span>
                      <span className="rounded-full bg-[#fcdfd2] px-2 py-0.5 text-[10px] font-[660] text-[#18171d]">
                        FREE
                      </span>
                    </div>
                    <p className="mt-2 text-[#a2a1a6]">
                      Room ID unlocks before match start.
                    </p>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-8">
                  <p className="type-eyebrow-sm text-[#74717a]">[ TOURNAMENTS &amp; SCRIMS ]</p>
                  <h3 className="type-h3 mt-2 text-[#18171d]">
                    Easy squad sign-ups
                  </h3>
                  <p className="mt-3 text-[15px] leading-6 text-[#74717a]">
                    Book scrim slots, get Room IDs, and chat with lobby hosts.
                  </p>
                  <div className="mt-auto pt-6">
                    <Link href="/scrims" className="btn-tertiary">
                      <span>Browse daily scrims</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            </CinematicReveal>
          </div>

          {/* Full-width feature card */}
          <CinematicReveal delay={0.12}>
            <article className="mt-6 grid border border-[#d1d0d3] bg-[#fcfbfc] lg:grid-cols-12">
              <div className="dither-card-header flex min-h-[200px] flex-col justify-between p-8 text-[#fcfbfc] lg:col-span-5">
                <span className="type-eyebrow-sm text-[#fcfbfc]/85">[ RANKINGS &amp; LFT ]</span>
                <div>
                  <p className="font-mono text-[12px] text-[#fcfbfc]/75">
                    Weekly · Monthly · All Time
                  </p>
                  <p className="mt-2 text-[22px] font-[660] leading-7 tracking-[-0.02em]">
                    Top squads &amp; MVP fragger boards
                  </p>
                </div>
              </div>
              <div className="flex flex-col justify-center p-5 sm:p-8 lg:col-span-7 lg:p-10">
                <p className="type-eyebrow-sm text-[#74717a]">[ LEADERBOARD ]</p>
                <h3 className="type-h3 mt-2 text-[#18171d]">
                  Weekly &amp; all-time rankings
                </h3>
                <p className="mt-3 max-w-[540px] text-[15px] leading-6 text-[#74717a]">
                  See top squads, top fraggers, and players looking for a team.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <Link href="/leaderboard" className="btn-primary">
                    View rankings
                  </Link>
                  <Link href="/players" className="btn-tertiary">
                    <span>Find players</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          </CinematicReveal>

          {/* Dark banner-flex strip inside white feature grid */}
          <CinematicReveal delay={0.14}>
            <div className="mt-6 flex min-h-[150px] flex-col justify-between gap-5 bg-[#18171d] p-5 text-[#fcfbfc] sm:p-8 md:flex-row md:items-center md:p-10">
              <div>
                <p className="type-eyebrow-sm text-[#a2a1a6]">[ VOICE &amp; ALERTS ]</p>
                <h3 className="type-h4 mt-2 text-[#fcfbfc]">
                  Squad voice rooms &amp; Room ID alerts on your phone.
                </h3>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link href="/voice" className="btn-banner-square">
                  Open voice chat
                </Link>
              </div>
            </div>
          </CinematicReveal>

          {/* Active Live Points Table when a tournament exists */}
          {liveTournament && (
            <div className="mt-20 border-t border-[#d1d0d3] pt-16">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="type-eyebrow text-[#74717a]">[ LIVE POINTS TABLE ]</p>
                  <h2 className="type-h2 mt-2 text-[#18171d]">{liveTournament.title}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <Link href="/scrims" className="btn-outline">
                    Daily scrims
                  </Link>
                  <Link href={`/live/${liveTournament.slug}`} className="btn-primary">
                    Full broadcast <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              <LivePointsTable
                slug={liveTournament.slug}
                initialStandings={liveStandings}
                initialIsLive={liveTournament.isLive}
                initialActiveMatch={liveTournament.activeMatchNumber}
                compact
                showFeed={false}
              />
            </div>
          )}

          {/* Tournaments Section inside White Band */}
          <div className="mt-20 border-t border-[#d1d0d3] pt-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-eyebrow text-[#74717a]">[ SCHEDULE ]</p>
                <h2 className="type-h2 mt-2 text-[#18171d]">Active tournaments</h2>
              </div>
              <Link
                href="/tournaments"
                className="text-[16px] font-[500] text-[#7759c2] underline underline-offset-4 hover:opacity-80"
              >
                Show all
              </Link>
            </div>

            {db.tournaments.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {db.tournaments.slice(0, 3).map((t) => (
                  <TournamentCard
                    key={t.id}
                    tournament={{
                      id: t.id,
                      slug: t.slug,
                      title: t.title,
                      subtitle: t.subtitle,
                      tier: t.tier,
                      format: t.format,
                      status: t.status,
                      isLive: t.isLive,
                      entryFeeInr: t.entryFeeInr,
                      prizePoolInr: t.prizePoolInr,
                      maxSlots: t.maxSlots,
                      registeredCount: t.registeredTeamIds.length,
                      startAt: t.startAt,
                      coverImage: t.coverImage,
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-start justify-between gap-4 border border-[#d1d0d3] bg-[#f2f1f5] p-8 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[18px] font-[660] text-[#18171d]">
                    No tournaments published yet
                  </p>
                  <p className="mt-1 text-[14px] text-[#74717a]">
                    Check back soon for upcoming Free Fire cups and daily scrims.
                  </p>
                </div>
                <Link href="/scrims" className="btn-primary">
                  View scrims
                </Link>
              </div>
            )}
          </div>

          {/* 4-up Platform Capabilities Icon Row */}
          <div className="mt-16 grid gap-px border border-[#d1d0d3] bg-[#d1d0d3] sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Trophy,
                title: "Tournaments",
                body: "Quick sign-ups and Room ID release.",
              },
              {
                icon: Radio,
                title: "Live Scores",
                body: "Points table updates after every match.",
              },
              {
                icon: Mic,
                title: "Voice Chat",
                body: "Talk with your squad right in the browser.",
              },
              {
                icon: ShieldCheck,
                title: "Fair Play",
                body: "Mobile-only rules and POV checks.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-[#fcfbfc] p-7">
                  <Icon className="h-6 w-6 text-[#fc6d26]" strokeWidth={1.75} />
                  <h3 className="mt-4 text-[18px] font-[660] text-[#18171d]">{item.title}</h3>
                  <p className="mt-2 text-[14px] leading-[22px] text-[#74717a]">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BAND 3 — DARK GRAPHITE SCORING CONTROL PLANE */}
      <section className="relative bg-[#18171d] py-14 text-[#fcfbfc] sm:py-24 lg:py-28">
        <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
          <CinematicReveal>
            <p className="type-eyebrow text-[#a2a1a6]">[ POINTS SYSTEM ]</p>
            <h2 className="type-h1 mt-3 max-w-[760px] text-[#fcfbfc]">
              Simple scoring.
            </h2>
            <p className="mt-4 max-w-[600px] text-[18px] leading-[26px] text-[#a2a1a6]">
              12-team placement points + 1 point per kill.
            </p>
          </CinematicReveal>

          {/* 3-up Numbered Cards */}
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "Total Booyahs",
                body: "Tied squads break first by number of 1st-place finishes across all matches.",
              },
              {
                num: "02",
                title: "Total Eliminations",
                body: "If Booyahs match, higher combined kill points take the higher rank.",
              },
              {
                num: "03",
                title: "Last Match Placement",
                body: "Remaining ties resolve by better placement in the most recent match.",
              },
            ].map((card) => (
              <div
                key={card.num}
                className="flex min-h-[220px] flex-col justify-between border border-[#45424d] bg-[#18171d] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="brand-gradient-text font-mono text-[22px] font-medium">
                    {card.num}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#a2a1a6]" />
                </div>
                <div>
                  <h3 className="type-h4 text-[#f7f7f5]">{card.title}</h3>
                  <p className="mt-2 text-[14px] leading-[22px] text-[#a2a1a6]">{card.body}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 12-Rank Placement Hairline Matrix */}
          <div className="mt-12 grid grid-cols-3 gap-px border border-[#45424d] bg-[#45424d] sm:grid-cols-4 lg:grid-cols-6">
            {placementEntries.map(({ place, pts }) => (
              <div
                key={place}
                className={`p-5 ${place === 1 ? "bg-[#3a3a3f]" : "bg-[#18171d]"}`}
              >
                <p className="font-mono text-[12px] uppercase text-[#a2a1a6]">
                  {place === 1 ? "[ BOOYAH ]" : `[ #${String(place).padStart(2, "0")} ]`}
                </p>
                <p className="mt-2 font-mono text-[32px] font-medium leading-none tracking-[-0.03em] text-[#fcfbfc] tabular-nums">
                  {pts}
                  <span className="ml-1 text-[12px] font-normal text-[#a2a1a6]">PTS</span>
                </p>
              </div>
            ))}
          </div>

          {/* Staggered Industry-Style Live Platform Stats */}
          <div className="mt-24 border-t border-[#45424d] pt-16">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-eyebrow text-[#a2a1a6]">[ STATS ]</p>
                <h2 className="type-h2 mt-2 text-[#fcfbfc]">Live stats</h2>
              </div>
              <Link href="/leaderboard" className="btn-tertiary-on-dark">
                <span>View rankings</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "[ TOURNAMENTS ]", value: String(db.tournaments.length), caption: "Open & past" },
                { label: "[ SQUADS ]", value: String(db.teams.length), caption: "Registered teams" },
                { label: "[ PLAYERS ]", value: String(playerCount), caption: "Active accounts" },
                { label: "[ PRIZE POOLS ]", value: formatInr(totalPrizeInr), caption: "Total prizes" },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`flex flex-col justify-between bg-[#3a3a3f] p-6 ${
                    idx % 2 === 1 ? "lg:translate-y-6" : ""
                  }`}
                >
                  <p className="border-b border-[#45424d] pb-3 font-mono text-[12px] uppercase text-[#a2a1a6]">
                    {stat.label}
                  </p>
                  <p className="type-stat-mono mt-6 text-[#fcfbfc]">{stat.value}</p>
                  <p className="mt-3 text-[14px] text-[#a2a1a6]">{stat.caption}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Registered Players Strip (only rendered when players exist) */}
          {featuredPlayers.length > 0 && (
            <div className="mt-20 border-t border-[#45424d] pt-14">
              <div className="mb-8 flex items-end justify-between gap-4">
                <h3 className="type-h3 text-[#f7f7f5]">Registered players</h3>
                <Link href="/players" className="btn-tertiary-on-dark">
                  <span>All players</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid gap-px border border-[#45424d] bg-[#45424d] sm:grid-cols-2 lg:grid-cols-4">
                {featuredPlayers.map((p) => (
                  <div key={p.id} className="bg-[#18171d] p-5">
                    <p className="font-mono text-[11px] uppercase text-[#a2a1a6]">
                      [ {p.inGameRole} ]
                    </p>
                    <p className="mt-2 text-[20px] font-[580] text-[#f7f7f5]">{p.ign}</p>
                    <p className="mt-2 font-mono text-[12px] text-[#a2a1a6] tabular-nums">
                      K/D {p.stats.kd.toFixed(2)} · {p.stats.booyahs} Booyahs
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BAND 4 — PAPER WHITE CLOSING GRADIENT DITHER CTA */}
      <section className="dither-cta-canvas relative overflow-hidden border-b border-[#d1d0d3] py-20 text-center text-[#18171d] sm:py-28 lg:py-36">
        <div className="pointer-events-none absolute left-0 top-0 opacity-90">
          <PixelMosaic variant="light" align="left" />
        </div>
        <div className="pointer-events-none absolute right-0 top-0 opacity-90">
          <PixelMosaic variant="light" align="right" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1170px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#74717a]">[ GET STARTED ]</p>
          <h2 className="type-display mx-auto mt-4 max-w-[780px] text-[#18171d]">
            Ready to drop in?
          </h2>
          <p className="mx-auto mt-5 max-w-[540px] text-[20px] leading-[29px] text-[#74717a]">
            Sign up, join a scrim, and play.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
            <Link href="/register" className="btn-primary">
              Create account
            </Link>
            <Link href="/app" className="btn-tertiary">
              <span>Install mobile app</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
