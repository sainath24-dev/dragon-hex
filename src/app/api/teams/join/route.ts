import { NextResponse } from "next/server";
import { getSessionFromCookies, requireAuth } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { addAuditLog, mutateDb, readDb } from "@/lib/store";
import { joinTeamByCodeSchema } from "@/lib/validation";

const MAX_SQUAD_MEMBERS = 5;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = (searchParams.get("code") || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Invite code required." }, { status: 400 });
  }

  const db = await readDb();
  const team = db.teams.find((t) => t.inviteCode.toUpperCase() === code);
  if (!team) {
    return NextResponse.json({ error: "Invite link not found or expired." }, { status: 404 });
  }

  const auth = await getSessionFromCookies();
  const alreadyMember = auth
    ? team.captainUserId === auth.user.id ||
      team.members.some(
        (m) => m.userId === auth.user.id || (auth.user.ffUid && m.ffUid === auth.user.ffUid)
      )
    : false;

  return NextResponse.json({
    team: {
      id: team.id,
      name: team.name,
      tag: team.tag,
      region: team.region,
      logoAccent: team.logoAccent,
      memberCount: team.members.length,
      maxMembers: MAX_SQUAD_MEMBERS,
      members: team.members.map((m) => ({
        ign: m.ign,
        inGameRole: m.inGameRole,
        isSubstitute: m.isSubstitute,
      })),
    },
    alreadyMember,
  });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`team-join:${getClientIp(request)}`, 20, 5 * 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = joinTeamByCodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invite code." }, { status: 400 });
  }

  const code = parsed.data.inviteCode.toUpperCase();
  const outcome = await mutateDb((db) => {
    const team = db.teams.find((t) => t.inviteCode.toUpperCase() === code);
    if (!team) return { status: 404 as const, error: "Invite link not found." };

    const already =
      team.captainUserId === auth.user.id ||
      team.members.some(
        (m) => m.userId === auth.user.id || (auth.user.ffUid && m.ffUid === auth.user.ffUid)
      );
    if (already) {
      return { status: 200 as const, team, alreadyMember: true };
    }

    if (team.members.length >= MAX_SQUAD_MEMBERS) {
      return { status: 409 as const, error: "This squad is already full (5/5 players)." };
    }

    team.members.push({
      userId: auth.user.id,
      ign: auth.user.ign,
      ffUid: auth.user.ffUid,
      inGameRole: auth.user.inGameRole,
      isSubstitute: team.members.length >= 4,
    });

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "TEAM_INVITE_JOINED",
      "TEAM",
      team.id,
      `${auth.user.ign} joined squad ${team.name} via invite link.`
    );

    return { status: 200 as const, team, alreadyMember: false };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }

  return NextResponse.json({
    ok: true,
    team: outcome.team,
    alreadyMember: outcome.alreadyMember,
  });
}
