import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { getDeskDataFromGarena, parseDeskSource } from "@/lib/garena-stats";
import { generateToken } from "@/lib/security";
import { addAuditLog, emitTournamentLiveSnapshot, mutateDb } from "@/lib/store";

const syncSchema = z.object({
  tournamentSlug: z.string().trim().min(2).max(120),
  matchIds: z.array(z.string().regex(/^\d{10,25}$/)).min(1).max(20),
});

/**
 * 1-Click sync: fetches official Garena India match stats and publishes them straight
 * into a live RUDRAX tournament, updating `/live/[slug]`, `/live/[slug]/overlay`,
 * and `/tournaments/[slug]` instantaneously over SSE!
 */
export async function POST(request: Request) {
  const auth = await requireStaff(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  const parsed = syncSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid sync parameters" }, { status: 400 });
  }

  let desk;
  try {
    desk = await getDeskDataFromGarena(
      parseDeskSource({ ids: parsed.data.matchIds.join(","), selected: "all" })
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Garena fetch failed" },
      { status: 502 }
    );
  }

  const palette = ["#7759c2", "#e53c97", "#fc6d26", "#7225ba", "#fcdfd2", "#a2a1a6", "#45424d", "#18171d"];

  const outcome = await mutateDb((db) => {
    const t = db.tournaments.find((x) => x.slug === parsed.data.tournamentSlug);
    if (!t) return null;

    const syncedTeams: string[] = [];
    for (let i = 0; i < desk.current.length; i++) {
      const gt = desk.current[i];
      let team = db.teams.find((x) => x.name.toLowerCase() === gt.team_name.toLowerCase());
      if (!team) {
        const tag = gt.team_name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || `T${i + 1}`;
        team = {
          id: `team-g-${generateToken(4)}`,
          name: gt.team_name,
          tag,
          logoAccent: palette[i % palette.length],
          captainUserId: auth.user.id,
          inviteCode: `${tag}-${generateToken(2).toUpperCase()}`,
          verified: true,
          region: "India (Garena Sync)",
          members: gt.players.slice(0, 5).map((p) => ({
            ign: p.player_name,
            ffUid: /^\d{7,14}$/.test(p.player_id) ? p.player_id : "1000000001",
            inGameRole: "FLEX" as const,
            isSubstitute: false,
          })),
          createdAt: new Date().toISOString(),
        };
        db.teams.push(team);
      }
      if (!t.registeredTeamIds.includes(team.id)) {
        t.registeredTeamIds.push(team.id);
      }
      syncedTeams.push(team.id);
    }

    const matchNum = t.matches.length + 1;
    const results = desk.current.map((gt, i) => {
      const team = db.teams.find((x) => x.name.toLowerCase() === gt.team_name.toLowerCase())!;
      return {
        teamId: team.id,
        placement: Math.max(1, Math.min(12, gt.position || i + 1)),
        kills: gt.eliminations,
      };
    });

    const now = new Date().toISOString();
    t.matches.push({
      id: `m-g-${generateToken(4)}`,
      matchNumber: matchNum,
      map: desk.matches[0]?.map || "Bermuda",
      status: "COMPLETED",
      startedAt: now,
      completedAt: now,
      results,
    });
    t.activeMatchNumber = matchNum;
    t.isLive = true;
    t.status = "LIVE";

    const winnerTeam = desk.booyah?.winner;
    if (winnerTeam) {
      const matched = db.teams.find((x) => x.name.toLowerCase() === winnerTeam.team_name.toLowerCase());
      if (matched) {
        t.booyahBanner = {
          teamId: matched.id,
          teamName: matched.name,
          teamTag: matched.tag,
          matchNumber: matchNum,
          kills: winnerTeam.eliminations,
          triggeredAt: now,
        };
      }
    }

    t.feed.unshift({
      id: `fd-${generateToken(4)}`,
      timestamp: now,
      type: "POINTS_UPDATE",
      headline: `Synced ${parsed.data.matchIds.length} official Garena Match ID(s) live`,
      detail: `${desk.current.length} squads updated from matchstats.freefireindiamobile.com.`,
    });
    t.updatedAt = now;

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "GARENA_MATCH_SYNCED",
      "TOURNAMENT",
      t.id,
      `Synced ${parsed.data.matchIds.length} Garena match ID(s) into ${t.title}.`
    );
    emitTournamentLiveSnapshot(db, t);
    return { tournamentSlug: t.slug, teamsSynced: syncedTeams.length, matchNumber: matchNum };
  });

  if (!outcome) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  return NextResponse.json(outcome);
}
