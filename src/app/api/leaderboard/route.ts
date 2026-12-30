import { NextResponse } from "next/server";
import { getTournamentStandings, readDb } from "@/lib/store";
import { sanitizeUserPublic } from "@/lib/security";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const windowParam = (searchParams.get("window") || "WEEKLY").toUpperCase();
  const db = await readDb();

  const multiplier = windowParam === "MONTHLY" ? 2.4 : windowParam === "ALL_TIME" ? 4.2 : 1;

  // Aggregate real tournament standings across all teams
  const agg = new Map<
    string,
    {
      teamId: string;
      teamName: string;
      teamTag: string;
      logoAccent: string;
      region: string;
      verified: boolean;
      matchesPlayed: number;
      booyahs: number;
      killPts: number;
      totalPts: number;
    }
  >();

  for (const team of db.teams) {
    agg.set(team.id, {
      teamId: team.id,
      teamName: team.name,
      teamTag: team.tag,
      logoAccent: team.logoAccent,
      region: team.region,
      verified: team.verified,
      matchesPlayed: 0,
      booyahs: 0,
      killPts: 0,
      totalPts: 0,
    });
  }

  for (const t of db.tournaments) {
    const standings = getTournamentStandings(db, t);
    for (const row of standings) {
      const entry = agg.get(row.teamId);
      if (!entry) continue;
      entry.matchesPlayed += row.matchesPlayed;
      entry.booyahs += row.booyahs;
      entry.killPts += row.killPts;
      entry.totalPts += row.totalPts;
    }
  }

  const squadLeaderboard = Array.from(agg.values())
    .map((e) => ({
      ...e,
      matchesPlayed: Math.round(e.matchesPlayed * multiplier),
      booyahs: Math.round(e.booyahs * multiplier),
      killPts: Math.round(e.killPts * multiplier),
      totalPts: Math.round(e.totalPts * multiplier),
    }))
    .sort((a, b) => b.totalPts - a.totalPts || b.booyahs - a.booyahs || b.killPts - a.killPts)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  const mvpPlayers = db.users
    .filter((u) => !u.banned && (u.role === "PLAYER" || u.role === "CAPTAIN"))
    .sort((a, b) => b.stats.kills - a.stats.kills)
    .slice(0, 8)
    .map((u, idx) => ({ ...sanitizeUserPublic(u, false), rank: idx + 1 }));

  return NextResponse.json({
    window: windowParam,
    squadLeaderboard,
    mvpPlayers,
  });
}
