import { NextResponse } from "next/server";
import { getSessionFromCookies, requireAuth } from "@/lib/auth";
import { generateToken, isAdminRole } from "@/lib/security";
import { addAuditLog, mutateDb, readDb } from "@/lib/store";
import { createTeamSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mineOnly = searchParams.get("mine") === "true";
  const db = await readDb();

  if (mineOnly) {
    const auth = await getSessionFromCookies();
    if (!auth) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const teams = isAdminRole(auth.user.role)
      ? db.teams
      : db.teams.filter(
          (t) =>
            t.captainUserId === auth.user.id ||
            t.members.some((m) => m.userId === auth.user.id || m.ffUid === auth.user.ffUid)
        );
    return NextResponse.json({ teams });
  }

  // Public team listing omits private invite codes
  const teams = db.teams.map((t) => ({
    id: t.id,
    name: t.name,
    tag: t.tag,
    logoAccent: t.logoAccent,
    verified: t.verified,
    region: t.region,
    memberCount: t.members.length,
    members: t.members.map((m) => ({ ign: m.ign, inGameRole: m.inGameRole, isSubstitute: m.isSubstitute })),
    createdAt: t.createdAt,
  }));
  return NextResponse.json({ teams });
}

export async function POST(request: Request) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createTeamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid squad details" },
      { status: 400 }
    );
  }

  const team = await mutateDb((db) => {
    const newTeam = {
      id: `team-${generateToken(5)}`,
      name: parsed.data.name,
      tag: parsed.data.tag,
      logoAccent: parsed.data.logoAccent,
      captainUserId: auth.user.id,
      inviteCode: `${parsed.data.tag}-${generateToken(2).toUpperCase()}`,
      verified: false,
      region: parsed.data.region,
      members: parsed.data.members.map((m, idx) => ({
        ...m,
        userId: idx === 0 ? auth.user.id : undefined,
      })),
      createdAt: new Date().toISOString(),
    };
    db.teams.push(newTeam);

    const captain = db.users.find((u) => u.id === auth.user.id);
    if (captain && captain.role === "PLAYER") {
      captain.role = "CAPTAIN";
    }

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "TEAM_CREATED",
      "TEAM",
      newTeam.id,
      `Created squad ${newTeam.name} [${newTeam.tag}].`
    );
    return newTeam;
  });

  return NextResponse.json({ team }, { status: 201 });
}
