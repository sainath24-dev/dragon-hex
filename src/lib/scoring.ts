import type { PointsPreset, StandingRow, Team, Tournament, TournamentMatch } from "./types.ts";

/**
 * Official Garena Free Fire World Series (FFWS) 12-team scoring matrix:
 * 1st (Booyah!): 12 pts, 2nd: 9, 3rd: 8, ..., 10th: 1, 11th-12th: 0.
 * Eliminations: 1 kill = 1 point (uncapped).
 */
export const OFFICIAL_FFWS_PRESET: PointsPreset = {
  placement: {
    1: 12,
    2: 9,
    3: 8,
    4: 7,
    5: 6,
    6: 5,
    7: 4,
    8: 3,
    9: 2,
    10: 1,
    11: 0,
    12: 0,
  },
  perKill: 1,
};

export function getPlacementPoints(placement: number, preset: PointsPreset): number {
  if (!Number.isFinite(placement) || placement < 1) return 0;
  return preset.placement[Math.floor(placement)] ?? 0;
}

export function calculateMatchScore(
  placement: number,
  kills: number,
  preset: PointsPreset = OFFICIAL_FFWS_PRESET,
  bonus = 0
): { placementPts: number; killPts: number; bonusPts: number; totalPts: number } {
  const safeKills = Math.max(0, Math.floor(kills || 0));
  const safeBonus = Math.floor(bonus || 0);
  const placementPts = getPlacementPoints(placement, preset);
  const killPts = safeKills * preset.perKill;
  return {
    placementPts,
    killPts,
    bonusPts: safeBonus,
    totalPts: placementPts + killPts + safeBonus,
  };
}

/**
 * Strict FFWS Tie-Breaker Order:
 * 1. Total Points (DESC)
 * 2. Total Booyahs / 1st-place finishes (DESC)
 * 3. Total Kill Points (DESC)
 * 4. Last-played match placement (ASC — lower placement number wins)
 * 5. Team name alphabetical (stable deterministic tiebreaker)
 */
export function compareStandings(a: Omit<StandingRow, "rank" | "deltaRank">, b: Omit<StandingRow, "rank" | "deltaRank">): number {
  if (b.totalPts !== a.totalPts) return b.totalPts - a.totalPts;
  if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs;
  if (b.killPts !== a.killPts) return b.killPts - a.killPts;
  const aLast = a.lastMatchPlacement > 0 ? a.lastMatchPlacement : 99;
  const bLast = b.lastMatchPlacement > 0 ? b.lastMatchPlacement : 99;
  if (aLast !== bLast) return aLast - bLast;
  return a.teamName.localeCompare(b.teamName);
}

function buildRowsFromMatches(
  teams: Team[],
  matches: TournamentMatch[],
  preset: PointsPreset
): Omit<StandingRow, "rank" | "deltaRank">[] {
  const map = new Map<string, Omit<StandingRow, "rank" | "deltaRank">>();

  for (const team of teams) {
    map.set(team.id, {
      teamId: team.id,
      teamName: team.name,
      teamTag: team.tag,
      logoAccent: team.logoAccent,
      matchesPlayed: 0,
      booyahs: 0,
      placementPts: 0,
      killPts: 0,
      bonusPts: 0,
      totalPts: 0,
      lastMatchPlacement: 99,
      lastMatchPts: 0,
      matchBreakdown: [],
    });
  }

  const orderedMatches = [...matches].sort((a, b) => a.matchNumber - b.matchNumber);

  for (const match of orderedMatches) {
    if (match.status === "SCHEDULED" && match.results.length === 0) continue;
    for (const res of match.results) {
      const row = map.get(res.teamId);
      if (!row) continue;
      const calc = calculateMatchScore(res.placement, res.kills, preset, res.bonus ?? 0);
      row.matchesPlayed += 1;
      if (res.placement === 1) row.booyahs += 1;
      row.placementPts += calc.placementPts;
      row.killPts += calc.killPts;
      row.bonusPts += calc.bonusPts;
      row.totalPts += calc.totalPts;
      row.lastMatchPlacement = res.placement;
      row.lastMatchPts = calc.totalPts;
      row.matchBreakdown.push({
        matchNumber: match.matchNumber,
        map: match.map,
        placement: res.placement,
        kills: res.kills,
        points: calc.totalPts,
      });
    }
  }

  return Array.from(map.values()).sort(compareStandings);
}

export function computeTournamentStandings(
  tournament: Pick<Tournament, "registeredTeamIds" | "matches" | "pointsPreset">,
  allTeams: Team[]
): StandingRow[] {
  const teamSet = new Set(tournament.registeredTeamIds);
  const teams = allTeams.filter((t) => teamSet.has(t.id));

  const sortedMatches = [...tournament.matches].sort((a, b) => a.matchNumber - b.matchNumber);
  const activeMatches = sortedMatches.filter((m) => m.results.length > 0);
  const current = buildRowsFromMatches(teams, activeMatches, tournament.pointsPreset);

  // Compute previous rank snapshot (excluding the latest scored match) so live UI shows ↑/↓ movement deltas
  const previousRanks = new Map<string, number>();
  if (activeMatches.length > 1) {
    const prev = buildRowsFromMatches(
      teams,
      activeMatches.slice(0, activeMatches.length - 1),
      tournament.pointsPreset
    );
    prev.forEach((r, idx) => previousRanks.set(r.teamId, idx + 1));
  }

  return current.map((row, idx) => {
    const rank = idx + 1;
    const prevRank = previousRanks.get(row.teamId);
    return {
      ...row,
      rank,
      previousRank: prevRank,
      deltaRank: prevRank ? prevRank - rank : 0,
    };
  });
}
