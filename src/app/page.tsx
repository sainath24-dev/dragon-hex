import Link from "next/link";
import { ArrowRight, ChevronRight, Mic, Radio, ShieldCheck, Trophy } from "lucide-react";
import { AnimatedCounter, KineticText, SpotlightCard } from "@/components/aaa-fx";
import { HeroStage } from "@/components/hero-stage";
import { LivePointsTable } from "@/components/live-points-table";
import { CinematicReveal } from "@/components/reveal";
import { TournamentCard } from "@/components/tournament-card";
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
    <div className="bg-[#11131a] text-[#f8fafc]">
      {/* BAND 1 — CLEAN CINEMATIC HERO + TICKER */}
      <HeroStage
        liveSlug={liveTournament?.slug}
        liveTitle={liveTournament?.title}
        liveMatchNumber={liveTournament?.activeMatchNumber}
        liveNow={Boolean(liveTournament?.isLive)}
      />

      {/* BAND 2 — PLATFORM HIGHLIGHTS (SLATE #151821) */}
      <section className="border-b border-white/10 bg-[#151821] py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <CinematicReveal>
            <p className="type-eyebrow text-[#38bdf8]">Platform</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <KineticText as="h2" text="Play. Track. Win." className="type-h1 text-white" />
              <Link href="/tournaments" className="btn-tertiary">
                <span>All tournaments</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </CinematicReveal>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <CinematicReveal>
              <SpotlightCard className="border border-white/12 bg-[#1c202c]">
                <article className="flex h-full flex-col">
                  <div className="relative h-[220px] overflow-hidden border-b border-white/10">
                    <img
                      src="/images/tournament-finals.jpg"
                      alt="Championship stage"
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1c202c] via-transparent to-transparent" />
                    <span className="badge-promo absolute left-4 top-4">Live Table</span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="type-eyebrow-sm text-[#ff8668]">Live Standings</p>
                    <h3 className="type-h3 mt-2 text-white">Real-time points table</h3>
                    <p className="mt-2 text-[15px] leading-6 text-[#b8c0d4]">
                      Points update automatically after every match with built-in tiebreakers and OBS overlays.
                    </p>
                    <div className="mt-auto pt-5">
                      <Link href="/live" className="btn-tertiary">
                        <span>Open live hub</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              </SpotlightCard>
            </CinematicReveal>

            <CinematicReveal delay={0.08}>
              <SpotlightCard className="border border-white/12 bg-[#1c202c]">
                <article className="flex h-full flex-col">
                  <div className="relative h-[220px] overflow-hidden border-b border-white/10">
                    <img
                      src="/images/tournament-scrims.jpg"
                      alt="Daily Free Fire scrims"
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1c202c] via-transparent to-transparent" />
                    <span className="badge-pill absolute left-4 top-4">Scrims</span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="type-eyebrow-sm text-[#38bdf8]">Tournaments &amp; Scrims</p>
                    <h3 className="type-h3 mt-2 text-white">Easy squad sign-ups</h3>
                    <p className="mt-2 text-[15px] leading-6 text-[#b8c0d4]">
                      Book daily BR &amp; CS slots, unlock Room IDs before start, and chat with lobby hosts.
                    </p>
                    <div className="mt-auto pt-5">
                      <Link href="/scrims" className="btn-tertiary">
                        <span>Browse daily scrims</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              </SpotlightCard>
            </CinematicReveal>
          </div>

          <CinematicReveal delay={0.12}>
            <SpotlightCard className="mt-6 border border-white/12 bg-[#1c202c]" tilt={1.5}>
              <article className="grid lg:grid-cols-12">
                <div className="relative min-h-[220px] overflow-hidden lg:col-span-5">
                  <img
                    src="/images/player-spotlight.jpg"
                    alt="Esports player spotlight"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#1c202c]/80 hidden lg:block" />
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
                  <p className="type-eyebrow-sm text-[#fbbf24]">Leaderboard</p>
                  <h3 className="type-h2 mt-2 text-white">Weekly &amp; all-time rankings</h3>
                  <p className="mt-2.5 max-w-[540px] text-[15px] leading-6 text-[#b8c0d4]">
                    See top squads, Booyah leaders, MVP fraggers, and verified players looking for a team.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-5">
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
            </SpotlightCard>
          </CinematicReveal>

          {/* Voice CTA Strip */}
          <CinematicReveal delay={0.14}>
            <div className="mt-6 flex flex-col justify-between gap-5 rounded-xl border border-[#38bdf8]/30 bg-[#182234] p-6 sm:p-8 md:flex-row md:items-center">
              <div>
                <p className="type-eyebrow-sm text-[#38bdf8]">Voice Chat</p>
                <h3 className="mt-1.5 text-[22px] font-bold text-white">
                  Squad voice rooms right in your browser.
                </h3>
                <p className="mt-1 max-w-[520px] text-[14px] text-[#cbd5e1]">
                  Create Duo, Trio, or Squad channels with clean live voice audio.
                </p>
              </div>
              <Link href="/voice" className="btn-banner-square shrink-0">
                <Mic className="h-4 w-4" />
                Open voice chat
              </Link>
            </div>
          </CinematicReveal>
        </div>
      </section>

      {/* BAND 3 — LIVE TABLE & ACTIVE TOURNAMENTS */}
      <section className="border-b border-white/10 bg-[#11131a] py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          {liveTournament && (
            <div className="mb-20">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="type-eyebrow inline-flex items-center gap-2 text-[#ff6b4a]">
                    <span className="h-2 w-2 rounded-full bg-[#ff4d2e] animate-live-dot" />
                    Live Points Table
                  </p>
                  <KineticText as="h2" text={liveTournament.title} className="type-h1 mt-2 text-white" />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link href="/scrims" className="btn-outline-dark">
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
                theme="dark"
                compact
                showFeed={false}
              />
            </div>
          )}

          <div>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-eyebrow text-[#fbbf24]">Schedule</p>
                <KineticText as="h2" text="Active tournaments" className="type-h1 mt-2 text-white" />
              </div>
              <Link href="/tournaments" className="btn-tertiary">
                <span>Show all</span>
                <ChevronRight className="h-4 w-4" />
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
              <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-white/12 bg-[#1c202c] p-8 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[18px] font-bold text-white">No tournaments published yet</p>
                  <p className="mt-1 text-[14px] text-[#b8c0d4]">
                    Check back soon for upcoming Free Fire cups and daily scrims.
                  </p>
                </div>
                <Link href="/scrims" className="btn-primary">
                  View scrims
                </Link>
              </div>
            )}
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Trophy, title: "Tournaments", body: "Quick sign-ups and Room ID release.", color: "#fbbf24" },
              { icon: Radio, title: "Live Scores", body: "Points update live after every match.", color: "#ff6b4a" },
              { icon: Mic, title: "Voice Chat", body: "Talk with your squad in the browser.", color: "#38bdf8" },
              { icon: ShieldCheck, title: "Fair Play", body: "Mobile-only rules and POV checks.", color: "#34d399" },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <CinematicReveal key={item.title} delay={idx * 0.05}>
                  <div className="h-full rounded-xl border border-white/12 bg-[#1c202c] p-5 transition-transform duration-200 hover:-translate-y-1">
                    <Icon className="h-6 w-6" style={{ color: item.color }} />
                    <h3 className="mt-3 text-[17px] font-bold text-white">{item.title}</h3>
                    <p className="mt-1.5 text-[14px] leading-5 text-[#b8c0d4]">{item.body}</p>
                  </div>
                </CinematicReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* BAND 4 — SCORING & LIVE STATS (SLATE #151821) */}
      <section className="border-b border-white/10 bg-[#151821] py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <CinematicReveal>
            <p className="type-eyebrow text-[#fbbf24]">Scoring System</p>
            <KineticText as="h2" text="Official 6+6 scoring" className="type-h1 mt-2 text-white" />
            <p className="mt-2.5 max-w-[560px] text-[16px] text-[#d4d9e6]">
              12-team placement points plus 1 point per kill.
            </p>
          </CinematicReveal>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { num: "01", title: "Total Booyahs", body: "Tied squads break first by number of 1st-place finishes." },
              { num: "02", title: "Total Eliminations", body: "If Booyahs match, higher kill points take the higher rank." },
              { num: "03", title: "Last Match Rank", body: "Remaining ties resolve by best rank in the final match." },
            ].map((card, idx) => (
              <CinematicReveal key={card.num} delay={idx * 0.06}>
                <div className="h-full rounded-xl border border-white/12 bg-[#1c202c] p-6">
                  <span className="font-mono text-[14px] font-semibold text-[#fbbf24]">
                    {card.num}
                  </span>
                  <h3 className="mt-3 text-[19px] font-bold text-white">{card.title}</h3>
                  <p className="mt-2 text-[14px] leading-6 text-[#b8c0d4]">{card.body}</p>
                </div>
              </CinematicReveal>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {placementEntries.map(({ place, pts }) => (
              <div
                key={place}
                className={`rounded-lg border p-4 ${
                  place === 1
                    ? "border-[#fbbf24]/60 bg-[#2b2617]"
                    : "border-white/12 bg-[#1c202c]"
                }`}
              >
                <p
                  className={`font-mono text-[11px] font-medium uppercase ${
                    place === 1 ? "text-[#fbbf24]" : "text-[#b8c0d4]"
                  }`}
                >
                  {place === 1 ? "Booyah" : `#${String(place).padStart(2, "0")}`}
                </p>
                <p className="mt-1.5 font-display text-[30px] font-extrabold leading-none text-white tabular-nums">
                  {pts}
                  <span className="ml-1 font-sans text-[11px] font-medium text-[#b8c0d4]">pts</span>
                </p>
              </div>
            ))}
          </div>

          <div className="mt-16 border-t border-white/12 pt-14">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-eyebrow text-[#38bdf8]">Stats</p>
                <KineticText as="h2" text="Live stats" className="type-h1 mt-2 text-white" />
              </div>
              <Link href="/leaderboard" className="btn-tertiary">
                <span>View rankings</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Tournaments", value: db.tournaments.length, caption: "Open & past", color: "#ff6b4a" },
                { label: "Squads", value: db.teams.length, caption: "Registered teams", color: "#38bdf8" },
                { label: "Players", value: playerCount, caption: "Active accounts", color: "#34d399" },
                { label: "Prize Pools", value: totalPrizeInr, prefix: "₹", caption: "Total prizes", color: "#fbbf24" },
              ].map((stat, idx) => (
                <CinematicReveal key={stat.label} delay={idx * 0.05}>
                  <div className="rounded-xl border border-white/12 bg-[#1c202c] p-6">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#b8c0d4]">
                      {stat.label}
                    </p>
                    <p className="type-stat-mono mt-3" style={{ color: stat.color }}>
                      <AnimatedCounter value={stat.value} prefix={stat.prefix} />
                    </p>
                    <p className="mt-2 text-[13px] text-[#b8c0d4]">{stat.caption}</p>
                  </div>
                </CinematicReveal>
              ))}
            </div>
          </div>

          {featuredPlayers.length > 0 && (
            <div className="mt-16 border-t border-white/12 pt-12">
              <div className="mb-6 flex items-end justify-between gap-4">
                <h3 className="type-h2 text-white">Featured players</h3>
                <Link href="/players" className="btn-tertiary">
                  <span>All players</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featuredPlayers.map((p) => (
                  <div key={p.id} className="rounded-xl border border-white/12 bg-[#1c202c] p-5">
                    <p className="font-mono text-[11px] uppercase text-[#38bdf8]">{p.inGameRole}</p>
                    <p className="mt-1.5 text-[18px] font-bold text-white">{p.ign}</p>
                    <p className="mt-1.5 font-mono text-[12px] text-[#b8c0d4] tabular-nums">
                      K/D {p.stats.kd.toFixed(2)} · {p.stats.booyahs} Booyahs
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BAND 5 — CLEAN CLOSING CTA */}
      <section className="relative overflow-hidden bg-[#11131a] py-20 text-center sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 60% at 50% 50%, rgba(255,77,46,0.12), transparent 70%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-[760px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#ff6b4a]">Get Started</p>
          <KineticText as="h2" text="Ready to drop in?" className="type-display mt-3 text-white" />
          <p className="mx-auto mt-4 max-w-[480px] text-[17px] leading-7 text-[#d4d9e6]">
            Create your account, join a daily scrim, and climb the live rankings.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link href="/register" className="btn-hero-gradient !px-7">
              <span>Create account</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link href="/app" className="btn-outline-dark !min-h-[54px] !px-6">
              Install mobile app
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
