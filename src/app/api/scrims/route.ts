import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { normalizeLobby } from "@/lib/lobbies";
import { generateToken, isAdminRole } from "@/lib/security";
import { addAuditLog, getTournamentStandings, mutateDb, readDb } from "@/lib/store";
import type { Team } from "@/lib/types";
import { scrimBookSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const mode = searchParams.get("mode");
  const format = searchParams.get("format");

  const db = await readDb();
  let slots = db.scrimSlots.map(normalizeLobby);
  if (category && category !== "ALL") {
    slots = slots.filter((s) => s.category === category);
  }
  if (mode && mode !== "ALL") {
    slots = slots.filter((s) => s.gameMode === mode);
  }
  if (format && format !== "ALL") {
    slots = slots.filter((s) => s.format === format);
  }

  const recentWinners = db.tournaments
    .filter((t) => t.matches.some((m) => m.results.length > 0))
    .flatMap((t) =>
      getTournamentStandings(db, t)
        .slice(0, 4)
        .map((row) => ({
          tournamentTitle: t.title,
          tournamentSlug: t.slug,
          teamName: row.teamName,
          teamTag: row.teamTag,
          logoAccent: row.logoAccent,
          totalPts: row.totalPts,
          kills: row.killPts,
          booyahs: row.booyahs,
        }))
    )
    .slice(0, 8);

  return NextResponse.json({ slots, recentWinners });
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

  const parsed = scrimBookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration details" },
      { status: 400 }
    );
  }

  const { slotId, entryType, teamId, quickTeam } = parsed.data;

  const outcome = await mutateDb((db) => {
    const rawSlot = db.scrimSlots.find((s) => s.id === slotId);
    if (!rawSlot) return { status: 404 as const, error: "Lobby not found." };
    const norm = normalizeLobby(rawSlot);
    if (rawSlot.status === "COMPLETED") {
      return { status: 400 as const, error: "This lobby is already completed." };
    }
    const existingEntries = rawSlot.entries ?? [];
    const currentCount = Math.max(rawSlot.bookedTeamIds.length, existingEntries.length);
    if (currentCount >= rawSlot.maxSlots || rawSlot.status === "FULL") {
      return { status: 409 as const, error: "This lobby is full." };
    }

    const now = new Date().toISOString();

    // Case 1: 1-click SOLO registration (no squad needed!)
    if (norm.format === "SOLO" || entryType === "SOLO") {
      if (existingEntries.some((e) => e.userId === auth.user.id)) {
        return { status: 409 as const, error: "You are already registered for this lobby." };
      }
      rawSlot.entries = [
        ...existingEntries,
        {
          id: `ent-${generateToken(4)}`,
          userId: auth.user.id,
          entryType: "SOLO",
          displayName: auth.user.ign,
          roster: [{ ign: auth.user.ign, ffUid: auth.user.ffUid }],
          joinedAt: now,
        },
      ];
      if (!rawSlot.bookedTeamIds.includes(auth.user.id)) {
        rawSlot.bookedTeamIds.push(auth.user.id);
      }
      if (Math.max(rawSlot.bookedTeamIds.length, rawSlot.entries.length) >= rawSlot.maxSlots) {
        rawSlot.status = "FULL";
      }
      addAuditLog(
        db,
        { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
        "LOBBY_SOLO_REGISTERED",
        norm.category,
        rawSlot.id,
        `Solo registered ${auth.user.ign} in ${rawSlot.title}.`
      );
      return { status: 200 as const, slot: normalizeLobby(rawSlot) };
    }

    // Case 2: Existing team OR inline Quick Team creation for DUO / SQUAD
    let team: Team | undefined;
    if (teamId) {
      team = db.teams.find((t) => t.id === teamId);
      if (!team) return { status: 404 as const, error: "Squad not found." };
      const ownsTeam =
        isAdminRole(auth.user.role) ||
        team.captainUserId === auth.user.id ||
        team.members.some((m) => m.userId === auth.user.id || m.ffUid === auth.user.ffUid);
      if (!ownsTeam) {
        return { status: 403 as const, error: "Forbidden: Not a member of this squad." };
      }
    } else if (quickTeam) {
      const members = [
        {
          userId: auth.user.id,
          ign: auth.user.ign,
          ffUid: auth.user.ffUid,
          inGameRole: auth.user.inGameRole,
          isSubstitute: false,
        },
        ...quickTeam.teammates.map((tm) => ({
          ign: tm.ign,
          ffUid: tm.ffUid,
          inGameRole: "FLEX" as const,
          isSubstitute: false,
        })),
      ];
      team = {
        id: `team-${generateToken(5)}`,
        name: quickTeam.name,
        tag: quickTeam.tag,
        logoAccent: "#7759c2",
        captainUserId: auth.user.id,
        inviteCode: generateToken(3).toUpperCase(),
        verified: false,
        region: quickTeam.region || "India",
        members,
        createdAt: now,
      };
      db.teams.unshift(team);
    } else {
      return {
        status: 400 as const,
        error: "Select an existing squad or fill in your team name & tag.",
      };
    }

    if (
      rawSlot.bookedTeamIds.includes(team.id) ||
      existingEntries.some((e) => e.teamId === team!.id || e.userId === auth.user.id)
    ) {
      return { status: 409 as const, error: "Your squad is already registered in this lobby." };
    }

    rawSlot.bookedTeamIds.push(team.id);
    rawSlot.entries = [
      ...existingEntries,
      {
        id: `ent-${generateToken(4)}`,
        userId: auth.user.id,
        entryType: "TEAM",
        teamId: team.id,
        displayName: team.name,
        tag: team.tag,
        roster: team.members.map((m) => ({ ign: m.ign, ffUid: m.ffUid })),
        joinedAt: now,
      },
    ];
    if (Math.max(rawSlot.bookedTeamIds.length, rawSlot.entries.length) >= rawSlot.maxSlots) {
      rawSlot.status = "FULL";
    }

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "LOBBY_SLOT_BOOKED",
      norm.category,
      rawSlot.id,
      `Booked ${rawSlot.title} (${norm.gameMode} ${norm.format}) for ${team.name} [${team.tag}].`
    );

    return { status: 200 as const, slot: normalizeLobby(rawSlot), createdTeam: team };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(outcome);
}
