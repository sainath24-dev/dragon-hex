import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { generateToken, isAdminRole } from "@/lib/security";
import { addAuditLog, emitTournamentLiveSnapshot, mutateDb } from "@/lib/store";
import type { Team } from "@/lib/types";
import { tournamentRegisterSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = tournamentRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration details." },
      { status: 400 }
    );
  }

  const outcome = await mutateDb((db) => {
    const t = db.tournaments.find((x) => x.slug === slug || x.id === slug);
    if (!t) return { status: 404 as const, error: "Tournament not found." };
    if (t.status !== "OPEN") {
      return { status: 400 as const, error: "Registration is closed for this tournament." };
    }
    if (t.registeredTeamIds.length >= t.maxSlots) {
      return { status: 409 as const, error: "Lobby is full." };
    }

    const now = new Date().toISOString();
    let team: Team | undefined;

    if (t.format === "SOLO" || parsed.data.entryType === "SOLO") {
      // Reuse existing solo team entry for this user or create one cleanly
      team = db.teams.find(
        (x) => x.captainUserId === auth.user.id && x.members.length === 1 && x.name === auth.user.ign
      );
      if (!team) {
        team = {
          id: `solo-${auth.user.id.slice(0, 8)}-${generateToken(2)}`,
          name: auth.user.ign,
          tag: auth.user.ign.replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase() || "SOLO",
          logoAccent: "#fc6d26",
          captainUserId: auth.user.id,
          inviteCode: generateToken(3).toUpperCase(),
          verified: auth.user.verified,
          region: "India",
          members: [
            {
              userId: auth.user.id,
              ign: auth.user.ign,
              ffUid: auth.user.ffUid,
              inGameRole: auth.user.inGameRole,
              isSubstitute: false,
            },
          ],
          createdAt: now,
        };
        db.teams.unshift(team);
      }
    } else if (parsed.data.teamId) {
      team = db.teams.find((x) => x.id === parsed.data.teamId);
      if (!team) return { status: 404 as const, error: "Squad not found." };
      const ownsTeam =
        isAdminRole(auth.user.role) ||
        team.captainUserId === auth.user.id ||
        team.members.some((m) => m.userId === auth.user.id || m.ffUid === auth.user.ffUid);
      if (!ownsTeam) {
        return { status: 403 as const, error: "Forbidden: You are not on this squad." };
      }
    } else if (parsed.data.quickTeam) {
      const qt = parsed.data.quickTeam;
      team = {
        id: `team-${generateToken(5)}`,
        name: qt.name,
        tag: qt.tag,
        logoAccent: "#7759c2",
        captainUserId: auth.user.id,
        inviteCode: generateToken(3).toUpperCase(),
        verified: false,
        region: qt.region || "India",
        members: [
          {
            userId: auth.user.id,
            ign: auth.user.ign,
            ffUid: auth.user.ffUid,
            inGameRole: auth.user.inGameRole,
            isSubstitute: false,
          },
          ...qt.teammates.map((tm) => ({
            ign: tm.ign,
            ffUid: tm.ffUid,
            inGameRole: "FLEX" as const,
            isSubstitute: false,
          })),
        ],
        createdAt: now,
      };
      db.teams.unshift(team);
    } else {
      return {
        status: 400 as const,
        error: "Select a squad or enter a team name and tag to register.",
      };
    }

    if (t.registeredTeamIds.includes(team.id)) {
      return { status: 409 as const, error: "Already registered in this tournament." };
    }

    t.registeredTeamIds.push(team.id);
    t.updatedAt = now;

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "SQUAD_REGISTERED",
      "TOURNAMENT",
      t.id,
      `Registered ${team.name} [${team.tag}] in ${t.title}.`
    );
    emitTournamentLiveSnapshot(db, t);
    return { status: 201 as const, registeredCount: t.registeredTeamIds.length, team };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(
    { ok: true, registeredCount: outcome.registeredCount, team: outcome.team },
    { status: 201 }
  );
}
