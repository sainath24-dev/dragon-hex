import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getLiveKitStatus } from "@/lib/livekit";
import { isAdminRole, sanitizeUserPublic } from "@/lib/security";
import { getTournamentStandings, readDb } from "@/lib/store";
import { normalizeLobby } from "@/lib/lobbies";

export async function GET() {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return auth;

  const db = await readDb();
  const isAdmin = isAdminRole(auth.user.role);
  const liveTournamentsCount = db.tournaments.filter((t) => t.isLive || t.status === "LIVE").length;

  return NextResponse.json({
    metrics: {
      totalPlayers: db.users.length,
      totalTeams: db.teams.length,
      totalTournaments: db.tournaments.length,
      liveTournamentsCount,
    },
    tournaments: db.tournaments.map((t) => ({
      ...t,
      standings: getTournamentStandings(db, t),
    })),
    teams: db.teams,
    players: isAdmin ? db.users.map((u) => sanitizeUserPublic(u, true)) : [],
    povSubmissions: db.povSubmissions.slice(0, 80),
    disputes: (db.disputes ?? []).slice(0, 80),
    newsPosts: (db.newsPosts ?? []).slice(0, 80),
    cafePhotos: db.cafePhotos ?? {},
    scrimSlots: db.scrimSlots.map(normalizeLobby),
    voiceChannels: db.voiceChannels,
    auditLogs: db.auditLogs.slice(0, 80),
    integrations: {
      backend: process.env.DATA_BACKEND === "supabase" ? "supabase" : "local",
      livekitConfigured: getLiveKitStatus().configured,
    },
  });
}
