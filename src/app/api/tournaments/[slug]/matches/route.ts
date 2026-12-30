import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { calculateMatchScore } from "@/lib/scoring";
import { generateToken } from "@/lib/security";
import {
  addAuditLog,
  emitTournamentLiveSnapshot,
  getTournamentStandings,
  mutateDb,
} from "@/lib/store";
import { matchResultsPayloadSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireStaff(request, true);
  if (auth instanceof NextResponse) return auth;

  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = matchResultsPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid match results" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const result = await mutateDb((db) => {
    const t = db.tournaments.find((x) => x.slug === slug || x.id === slug);
    if (!t) return null;

    // Validate submitted team IDs belong to this tournament
    const validTeamIds = new Set(t.registeredTeamIds);
    const cleanedResults = d.results.filter((r) => validTeamIds.has(r.teamId));
    if (cleanedResults.length === 0) {
      return { error: "No registered teams matched the submitted results." as const };
    }

    const now = new Date().toISOString();
    let match = t.matches.find((m) => m.matchNumber === d.matchNumber);
    if (!match) {
      match = {
        id: `m-${generateToken(4)}`,
        matchNumber: d.matchNumber,
        map: d.map,
        status: d.status,
        startedAt: now,
        results: [],
      };
      t.matches.push(match);
    }

    match.map = d.map;
    match.status = d.status;
    if (d.status === "COMPLETED") {
      match.completedAt = now;
    }
    match.results = cleanedResults;

    // Update active match pointer & feed
    t.activeMatchNumber = d.matchNumber;
    const winner = cleanedResults.find((r) => r.placement === 1);
    if (winner) {
      const winTeam = db.teams.find((team) => team.id === winner.teamId);
      const score = calculateMatchScore(winner.placement, winner.kills, t.pointsPreset, winner.bonus ?? 0);
      if (winTeam) {
        if (d.triggerBooyahBanner && d.status === "COMPLETED") {
          t.booyahBanner = {
            teamId: winTeam.id,
            teamName: winTeam.name,
            teamTag: winTeam.tag,
            matchNumber: d.matchNumber,
            kills: winner.kills,
            triggeredAt: now,
          };
        }
        t.feed.unshift({
          id: `fd-${generateToken(4)}`,
          timestamp: now,
          type: d.status === "COMPLETED" ? "BOOYAH" : "POINTS_UPDATE",
          teamTag: winTeam.tag,
          headline:
            d.status === "COMPLETED"
              ? `BOOYAH! ${winTeam.name} win Match ${d.matchNumber} — ${d.map}`
              : `Live scoring updated for Match ${d.matchNumber} (${d.map})`,
          detail: `${winner.kills} eliminations + ${score.placementPts} placement = ${score.totalPts} match pts.`,
        });
      }
    } else {
      t.feed.unshift({
        id: `fd-${generateToken(4)}`,
        timestamp: now,
        type: "POINTS_UPDATE",
        headline: `Match ${d.matchNumber} (${d.map}) standings recalculated live.`,
      });
    }

    if (t.feed.length > 50) t.feed.length = 50;
    t.updatedAt = now;

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "MATCH_SCORED",
      "TOURNAMENT",
      t.id,
      `Published Match ${d.matchNumber} (${d.map}, ${d.status}) for ${cleanedResults.length} teams.`
    );

    const standings = getTournamentStandings(db, t);
    emitTournamentLiveSnapshot(db, t);
    return { standings, match, booyahBanner: t.booyahBanner ?? null, updatedAt: now };
  });

  if (!result) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(result);
}
