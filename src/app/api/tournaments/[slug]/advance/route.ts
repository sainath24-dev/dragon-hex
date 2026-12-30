import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { OFFICIAL_FFWS_PRESET } from "@/lib/scoring";
import { generateToken } from "@/lib/security";
import {
  addAuditLog,
  getTournamentStandings,
  mutateDb,
  stripPrivateTournamentFields,
} from "@/lib/store";
import { advanceStageSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = advanceStageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid stage advance payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date().toISOString();

  const outcome = await mutateDb((db) => {
    const src = db.tournaments.find((t) => t.slug === slug || t.id === slug);
    if (!src) return { status: 404 as const, error: "Source tournament not found." };

    const standings = getTournamentStandings(db, src);
    const qualified = standings.slice(0, d.topN);
    if (qualified.length === 0) {
      return { status: 400 as const, error: "No standings yet to advance squads." };
    }
    const qualifiedIds = qualified.map((r) => r.teamId);

    // Option A: Promote directly into an existing tournament
    if (d.targetSlug) {
      const target = db.tournaments.find(
        (t) => t.slug === d.targetSlug || t.id === d.targetSlug
      );
      if (!target) {
        return { status: 404 as const, error: "Target tournament not found." };
      }
      if (target.id === src.id) {
        return { status: 400 as const, error: "Choose a different target tournament." };
      }
      let added = 0;
      for (const tid of qualifiedIds) {
        if (!target.registeredTeamIds.includes(tid) && target.registeredTeamIds.length < target.maxSlots) {
          target.registeredTeamIds.push(tid);
          added++;
        }
      }
      target.updatedAt = now;
      target.feed.unshift({
        id: `fd-${generateToken(4)}`,
        timestamp: now,
        type: "ADMIN_NOTE",
        headline: `${added} qualified squad(s) promoted from ${src.title}.`,
      });
      addAuditLog(
        db,
        { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
        "STAGE_ADVANCED",
        "TOURNAMENT",
        target.id,
        `Promoted top ${added} squads from ${src.title} into ${target.title}.`
      );
      return {
        status: 200 as const,
        tournament: stripPrivateTournamentFields(target),
        promotedCount: added,
        createdNew: false,
      };
    }

    // Option B: Create next-stage tournament pre-loaded with top N qualified squads
    const stageLabel = d.nextStage === "SEMIS" ? "Semis" : "Grand Finals";
    const title = d.nextTitle?.trim() || `${src.title} — ${stageLabel}`;
    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 44);
    const nextSlug = `${baseSlug}-${generateToken(2)}`;

    const nextTournament = {
      id: `trn-${generateToken(5)}`,
      slug: nextSlug,
      title: title.slice(0, 80),
      subtitle: `Qualified top ${qualifiedIds.length} squads from ${src.title}`.slice(0, 160),
      tier: src.tier,
      game: src.game,
      format: src.format,
      status: "OPEN" as const,
      entryFeeInr: 0,
      prizePoolInr: src.prizePoolInr,
      prizeBreakdown: src.prizeBreakdown,
      maxSlots: Math.max(src.maxSlots, qualifiedIds.length, 12),
      startAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      endAt: new Date(Date.now() + 28 * 3600 * 1000).toISOString(),
      coverImage: src.coverImage,
      streamUrl: src.streamUrl,
      isLive: false,
      activeMatchNumber: 1,
      pointsPreset: OFFICIAL_FFWS_PRESET,
      rules: src.rules,
      maps: src.maps,
      roomCredentials: {
        roomId: "PENDING",
        roomPassword: "LOCKED",
        released: false,
        serverRegion: "India",
        checkInNote: "Qualified squads check in 10 min before start.",
      },
      registeredTeamIds: qualifiedIds,
      stage: d.nextStage,
      qualifyTopN: 0,
      rushTargetPts: src.rushTargetPts ?? 0,
      parentTournamentSlug: src.slug,
      matches: src.maps.map((map, i) => ({
        id: `m-${generateToken(4)}-${i + 1}`,
        matchNumber: i + 1,
        map,
        status: "SCHEDULED" as const,
        results: [],
      })),
      feed: [
        {
          id: `fd-${generateToken(4)}`,
          timestamp: now,
          type: "ADMIN_NOTE" as const,
          headline: `Advanced top ${qualifiedIds.length} squads from ${src.title}.`,
        },
      ],
      booyahBanner: null,
      createdAt: now,
      updatedAt: now,
    };

    db.tournaments.unshift(nextTournament);
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "STAGE_ADVANCED",
      "TOURNAMENT",
      nextTournament.id,
      `Created ${stageLabel} (${nextTournament.title}) with top ${qualifiedIds.length} squads from ${src.title}.`
    );

    return {
      status: 201 as const,
      tournament: stripPrivateTournamentFields(nextTournament),
      promotedCount: qualifiedIds.length,
      createdNew: true,
    };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(
    {
      tournament: outcome.tournament,
      promotedCount: outcome.promotedCount,
      createdNew: outcome.createdNew,
    },
    { status: outcome.status }
  );
}
