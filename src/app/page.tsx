import Link from "next/link";
import { ArrowRight, ChevronRight, Flame, Mic, Radio, ShieldCheck, Swords, Trophy } from "lucide-react";
import {
  AnimatedCounter,
  ArenaParticles,
  KineticText,
  ScrollParallax,
  SpotlightCard,
} from "@/components/aaa-fx";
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
    <div className="bg-[#08080c] text-[#f4f5f8]">
      {/* BAND 1 — FULL-BLEED CHAMPIONSHIP ARENA HERO + MARQUEE */}
      <HeroStage
        liveSlug={liveTournament?.slug}
        liveTitle={liveTournament?.title}
        liveMatchNumber={liveTournament?.activeMatchNumber}
        liveNow={Boolean(liveTournament?.isLive)}
      />

      {/* BAND 2 — CYBER ARENA PILLARS (DEEP BLUE STAGE VIBE) */}
      <section className="relative overflow-hidden bg-[#0a0c14] py-20 sm:py-28">
        <ScrollParallax offset={45} className="absolute inset-0 opacity-28">
          <img
            src="/images/stage-ffic-cyber.jpg"
            alt=""
            aria-hidden="true"
            className="h-[118%] w-full object-cover"
          />
        </ScrollParallax>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #08080c 0%, rgba(10,12,20,0.72) 25%, rgba(10,12,20,0.78) 75%, #08080c 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 top-16 select-none font-display text-[170px] font-black uppercase leading-none text-[#00d2ff]/[0.035] sm:text-[250px]"
        >
          ARENA
        </div>

        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <CinematicReveal>
            <p className="type-eyebrow text-[#00d2ff]">// ARENA MODULES</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-6">
              <KineticText
                as="h2"
                text="Play. Track. Win."
                className="type-h1 text-white"
              />
              <Link href="/tournaments" className="btn-tertiary">
                <span>All tournaments</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </CinematicReveal>

          {/* Two-up high-graphic 3D arena showcase cards */}
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <CinematicReveal>
              <SpotlightCard
                glowColor="rgba(255, 59, 31, 0.28)"
                className="aaa-chamfer border border-white/12 bg-[#10111a]/92"
              >
                <article className="flex h-full flex-col">
                  <div className="relative h-[230px] overflow-hidden border-b border-white/10">
                    <img
                      src="/images/tournament-finals.jpg"
                      alt="Championship stage"
                      className="h-full w-full object-cover opacity-80 transition-transform duration-700 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#10111a] via-[#10111a]/35 to-transparent" />
                    <div className="absolute left-5 right-5 top-5 flex items-center justify-between">
                      <span className="badge-promo">LIVE TABLE</span>
                      <span className="font-mono text-[11px] uppercase tracking-widest text-white/80">
                        12 TEAMS
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between border border-white/15 bg-[#08080c]/85 px-4 py-2.5 font-mono text-[12px] backdrop-blur-md">
                      <span className="text-[#ffc107]">#01 · 12 + KILLS</span>
                      <span className="text-[#00d2ff]">AUTO TIEBREAK</span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-7">
                    <p className="type-eyebrow-sm text-[#ff8a65]">// LIVE STANDINGS</p>
                    <h3 className="type-h3 mt-2 text-white">Real-Time Points Table</h3>
                    <p className="mt-2.5 text-[15px] leading-6 text-[#9aa0b4]">
                      Points update after every match with instant tiebreakers and OBS overlays.
                    </p>
                    <div className="mt-auto pt-6">
                      <Link href="/live" className="btn-tertiary">
                        <span>Open live hub</span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              </SpotlightCard>
            </CinematicReveal>

            <CinematicReveal delay={0.1}>
              <SpotlightCard
                glowColor="rgba(0, 210, 255, 0.28)"
                className="aaa-chamfer border border-white/12 bg-[#10111a]/92"
              >
                <article className="flex h-full flex-col">
                  <div className="relative h-[230px] overflow-hidden border-b border-white/10">
                    <img
                      src="/images/tournament-scrims.jpg"
                      alt="Daily Free Fire scrims"
                      className="h-full w-full object-cover opacity-80 transition-transform duration-700 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#10111a] via-[#10111a]/35 to-transparent" />
                    <div className="absolute left-5 right-5 top-5 flex items-center justify-between">
                      <span className="badge-pill text-[#00d2ff]">SCRIMS</span>
                      <span className="font-mono text-[11px] uppercase tracking-widest text-white/80">
                        OPEN SLOTS
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between border border-white/15 bg-[#08080c]/85 px-4 py-2.5 font-mono text-[12px] backdrop-blur-md">
                      <span className="text-white">BR &amp; CS · SQUAD / DUO / SOLO</span>
                      <span className="text-[#ffc107]">ROOM ID</span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-7">
                    <p className="type-eyebrow-sm text-[#7de7ff]">// TOURNAMENTS &amp; SCRIMS</p>
                    <h3 className="type-h3 mt-2 text-white">Easy Squad Sign-Ups</h3>
                    <p className="mt-2.5 text-[15px] leading-6 text-[#9aa0b4]">
                      Book daily scrim slots, unlock Room IDs before drop, and coordinate with hosts.
                    </p>
                    <div className="mt-auto pt-6">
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

          {/* Full-width Player Spotlight / Rankings Banner */}
          <CinematicReveal delay={0.14}>
            <SpotlightCard
              glowColor="rgba(255, 193, 7, 0.24)"
              tilt={3}
              className="aaa-chamfer mt-6 border border-white/12 bg-[#10111a]/92"
            >
              <article className="grid lg:grid-cols-12">
                <div className="relative min-h-[240px] overflow-hidden lg:col-span-5">
                  <img
                    src="/images/player-spotlight.jpg"
                    alt="Esports player spotlight"
                    className="h-full w-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#10111a]/30 to-[#10111a]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#10111a]/90 via-transparent to-transparent lg:hidden" />
                  <span className="badge-pill absolute left-5 top-5 text-[#ffc107]">
                    RANKINGS &amp; LFT
                  </span>
                </div>
                <div className="flex flex-col justify-center p-7 lg:col-span-7 lg:p-11">
                  <p className="type-eyebrow-sm text-[#ffc107]">// LEADERBOARD</p>
                  <h3 className="type-h2 mt-2 text-white">Weekly &amp; All-Time Rankings</h3>
                  <p className="mt-3 max-w-[560px] text-[15px] leading-6 text-[#9aa0b4]">
                    Track top squads, Booyah counts, MVP fraggers, and verified players looking for a team.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-5">
                    <Link href="/leaderboard" className="btn-primary">
                      View Rankings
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

          {/* Voice & Alerts Mecha Titanium Banner */}
          <CinematicReveal delay={0.18}>
            <div className="aaa-chamfer relative mt-6 overflow-hidden border border-[#00d2ff]/35 bg-[#0c111b]">
              <img
                src="/images/stage-mecha-titanium.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#080c14]/95 via-[#080c14]/75 to-[#081526]/70"
              />
              <div className="relative z-10 flex flex-col justify-between gap-6 p-7 sm:p-10 md:flex-row md:items-center">
                <div>
                  <p className="type-eyebrow-sm text-[#00d2ff]">// VOICE &amp; ALERTS</p>
                  <h3 className="type-h3 mt-2 text-white">
                    Squad voice rooms right in your browser.
                  </h3>
                  <p className="mt-2 max-w-[520px] text-[14px] text-[#9aa0b4]">
                    Create Duo, Trio, or Squad rooms with clean push-to-talk audio and empty-room auto cleanup.
                  </p>
                </div>
                <div className="shrink-0">
                  <Link href="/voice" className="btn-banner-square">
                    <Mic className="h-4 w-4" />
                    Open Voice Server
                  </Link>
                </div>
              </div>
            </div>
          </CinematicReveal>
        </div>
      </section>

      {/* BAND 3 — LIVE POINTS TABLE & TOURNAMENTS (VOID OBSIDIAN ARENA) */}
      <section className="relative overflow-hidden border-t border-white/10 bg-[#08080c] py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 45% at 50% 0%, rgba(255,59,31,0.12), transparent 65%)",
          }}
        />
        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          {liveTournament && (
            <div className="mb-20">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="type-eyebrow inline-flex items-center gap-2 text-[#ff3b1f]">
                    <span className="h-2 w-2 rounded-full bg-[#ff3b1f] animate-live-dot" />
                    LIVE STANDINGS
                  </p>
                  <KineticText as="h2" text={liveTournament.title} className="type-h1 mt-2 text-white" />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link href="/scrims" className="btn-outline-dark">
                    Daily Scrims
                  </Link>
                  <Link href={`/live/${liveTournament.slug}`} className="btn-primary">
                    Full Broadcast <ArrowRight className="h-4 w-4" />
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

          {/* Active Tournaments */}
          <div>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-eyebrow text-[#ffc107]">// SCHEDULE</p>
                <KineticText as="h2" text="Active Tournaments" className="type-h1 mt-2 text-white" />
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
              <div className="aaa-chamfer flex flex-col items-start justify-between gap-4 border border-white/12 bg-[#10111a] p-8 sm:flex-row sm:items-center">
                <div>
                  <p className="font-display text-[26px] font-black uppercase text-white">
                    No tournaments published yet
                  </p>
                  <p className="mt-1 text-[14px] text-[#9aa0b4]">
                    Check back soon for upcoming Free Fire cups and daily scrims.
                  </p>
                </div>
                <Link href="/scrims" className="btn-primary">
                  View Scrims
                </Link>
              </div>
            )}
          </div>

          {/* 4-up Glowing Capability Strip */}
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Trophy, title: "Tournaments", body: "Quick sign-ups and automated Room ID release.", color: "#ffc107" },
              { icon: Radio, title: "Live Scores", body: "Points table updates live after every match.", color: "#ff3b1f" },
              { icon: Mic, title: "Voice Chat", body: "Talk with your squad right inside the browser.", color: "#00d2ff" },
              { icon: ShieldCheck, title: "Fair Play", body: "Mobile-only rules, disputes, and POV checks.", color: "#22c55e" },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <CinematicReveal key={item.title} delay={idx * 0.06}>
                  <div
                    className="aaa-chamfer-sm aaa-carbon h-full border border-white/10 p-6 transition-transform duration-300 hover:-translate-y-1.5"
                    style={{ borderTop: `2px solid ${item.color}` }}
                  >
                    <div
                      className="aaa-chamfer-sm flex h-11 w-11 items-center justify-center"
                      style={{ backgroundColor: `${item.color}1c`, color: item.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-[24px] font-black uppercase text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-5 text-[#9aa0b4]">{item.body}</p>
                  </div>
                </CinematicReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* BAND 4 — CHAMPIONSHIP GOLD SCORING CONTROL PLANE */}
      <section className="relative overflow-hidden border-t border-white/10 bg-[#0b0a0f] py-20 sm:py-28">
        <ScrollParallax offset={40} className="absolute inset-0 opacity-24">
          <img
            src="/images/stage-ffws-gold.jpg"
            alt=""
            aria-hidden="true"
            className="h-[118%] w-full object-cover"
          />
        </ScrollParallax>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #08080c 0%, rgba(11,10,15,0.75) 28%, rgba(11,10,15,0.82) 78%, #08080c 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 top-20 select-none font-display text-[170px] font-black uppercase leading-none text-[#ffc107]/[0.04] sm:text-[260px]"
        >
          POINTS
        </div>

        <div className="relative z-10 mx-auto max-w-[1240px] px-4 sm:px-6">
          <CinematicReveal>
            <p className="type-eyebrow text-[#ffc107]">// SCORING SYSTEM</p>
            <KineticText as="h2" text="Official 6+6 Scoring." className="type-h1 mt-2 text-white" />
            <p className="mt-3 max-w-[580px] text-[16px] text-[#cbd5e1]">
              12-team placement points plus 1 point per confirmed elimination.
            </p>
          </CinematicReveal>

          {/* 3-up Tiebreaker Cards */}
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              {
                num: "01",
                title: "Total Booyahs",
                body: "Tied squads break first by number of 1st-place finishes across all matches.",
                accent: "#ffc107",
              },
              {
                num: "02",
                title: "Total Eliminations",
                body: "If Booyahs match, higher combined kill points take the higher rank.",
                accent: "#ff3b1f",
              },
              {
                num: "03",
                title: "Last Match Rank",
                body: "Remaining ties resolve by better placement in the most recent match.",
                accent: "#00d2ff",
              },
            ].map((card, idx) => (
              <CinematicReveal key={card.num} delay={idx * 0.08}>
                <SpotlightCard
                  glowColor={`${card.accent}33`}
                  className="aaa-chamfer aaa-carbon border border-white/12 p-7"
                >
                  <div className="relative flex min-h-[205px] flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span
                        className="font-display text-[56px] font-black leading-[0.82]"
                        style={{ color: card.accent }}
                      >
                        {card.num}
                      </span>
                      <Flame className="h-5 w-5 opacity-60" style={{ color: card.accent }} />
                    </div>
                    <div className="mt-6">
                      <h3 className="type-h4 text-white">{card.title}</h3>
                      <p className="mt-2 text-[14px] leading-5 text-[#9aa0b4]">{card.body}</p>
                    </div>
                  </div>
                </SpotlightCard>
              </CinematicReveal>
            ))}
          </div>

          {/* 12-Rank Placement Matrix */}
          <div className="mt-10 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {placementEntries.map(({ place, pts }) => (
              <div
                key={place}
                className={`aaa-chamfer-sm border p-4 transition-transform duration-200 hover:-translate-y-1 ${
                  place === 1
                    ? "border-[#ffc107]/70 bg-gradient-to-br from-[#3a2906] to-[#17120a]"
                    : "border-white/10 bg-[#10111a]/90"
                }`}
              >
                <p
                  className={`font-hud text-[11px] font-bold uppercase tracking-[0.18em] ${
                    place === 1 ? "text-[#ffc107]" : "text-[#9aa0b4]"
                  }`}
                >
                  {place === 1 ? "BOOYAH" : `#${String(place).padStart(2, "0")}`}
                </p>
                <p className="mt-1 font-display text-[36px] font-black leading-none text-white tabular-nums">
                  {pts}
                  <span className="ml-1 font-hud text-[11px] font-bold text-[#9aa0b4]">PTS</span>
                </p>
              </div>
            ))}
          </div>

          {/* Animated Odometer Live Stats */}
          <div className="mt-20 border-t border-white/12 pt-16">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="type-eyebrow text-[#00d2ff]">// ARENA TELEMETRY</p>
                <KineticText as="h2" text="Live Stats" className="type-h1 mt-2 text-white" />
              </div>
              <Link href="/leaderboard" className="btn-tertiary">
                <span>View rankings</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "TOURNAMENTS", value: db.tournaments.length, caption: "Open & past", color: "#ff3b1f" },
                { label: "SQUADS", value: db.teams.length, caption: "Registered teams", color: "#00d2ff" },
                { label: "PLAYERS", value: playerCount, caption: "Active accounts", color: "#22c55e" },
                { label: "PRIZE POOLS", value: totalPrizeInr, prefix: "₹", caption: "Total prizes", color: "#ffc107" },
              ].map((stat, idx) => (
                <CinematicReveal key={stat.label} delay={idx * 0.07}>
                  <div
                    className={`aaa-chamfer aaa-carbon border border-white/12 p-6 ${
                      idx % 2 === 1 ? "lg:translate-y-5" : ""
                    }`}
                    style={{ borderTop: `3px solid ${stat.color}` }}
                  >
                    <p className="border-b border-white/10 pb-2.5 font-hud text-[11px] font-bold uppercase tracking-[0.2em] text-[#9aa0b4]">
                      {stat.label}
                    </p>
                    <p className="type-stat-mono mt-5" style={{ color: stat.color }}>
                      <AnimatedCounter value={stat.value} prefix={stat.prefix} />
                    </p>
                    <p className="mt-2 font-hud text-[12px] font-bold uppercase tracking-[0.14em] text-[#9aa0b4]">
                      {stat.caption}
                    </p>
                  </div>
                </CinematicReveal>
              ))}
            </div>
          </div>

          {/* Registered Players Strip */}
          {featuredPlayers.length > 0 && (
            <div className="mt-20 border-t border-white/12 pt-14">
              <div className="mb-8 flex items-end justify-between gap-4">
                <h3 className="type-h2 text-white">Featured Players</h3>
                <Link href="/players" className="btn-tertiary">
                  <span>All players</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featuredPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="aaa-chamfer-sm aaa-carbon border border-white/10 p-5 transition hover:border-[#00d2ff]/60"
                  >
                    <p className="font-hud text-[11px] font-bold uppercase tracking-[0.2em] text-[#00d2ff]">
                      {p.inGameRole}
                    </p>
                    <p className="mt-2 font-display text-[28px] font-black uppercase leading-none text-white">
                      {p.ign}
                    </p>
                    <p className="mt-2 font-mono text-[12px] text-[#9aa0b4] tabular-nums">
                      K/D {p.stats.kd.toFixed(2)} · {p.stats.booyahs} Booyahs
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BAND 5 — BLOOD SAMURAI CLIMAX CTA */}
      <section className="relative overflow-hidden border-t border-white/10 bg-[#0b0507] py-24 text-center sm:py-32">
        <ScrollParallax offset={40} className="absolute inset-0 opacity-65">
          <img
            src="/images/stage-blood-samurai.jpg"
            alt=""
            aria-hidden="true"
            className="h-[118%] w-full object-cover"
          />
        </ScrollParallax>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 65% at 50% 50%, rgba(255,59,31,0.22), rgba(8,8,12,0.88) 70%)",
          }}
        />
        <ArenaParticles variant="fire" density={38} className="opacity-75" />

        <div className="relative z-10 mx-auto max-w-[1000px] px-4 sm:px-6">
          <p className="type-eyebrow text-[#ff8a65]">// DROP IN NOW</p>
          <KineticText
            as="h2"
            text="Ready to Drop In?"
            className="type-display mx-auto mt-3 text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.8)]"
          />
          <p className="mx-auto mt-4 max-w-[520px] font-hud text-[20px] font-semibold text-[#cbd5e1]">
            Create your squad profile, join daily scrims, and climb the live rankings.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-5">
            <Link href="/register" className="btn-hero-gradient !max-w-[300px] !justify-center">
              <Swords className="h-5 w-5" />
              <span>Create Account</span>
            </Link>
            <Link href="/app" className="btn-outline-dark !min-h-[64px] !px-7">
              Install Mobile App
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
