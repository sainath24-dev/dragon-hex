import { NextResponse } from "next/server";
import { getSessionFromCookies, requireAdmin, requireStaff } from "@/lib/auth";
import { generateToken, isAdminRole, isStaffRole } from "@/lib/security";
import {
  addAuditLog,
  emitTournamentLiveSnapshot,
  getTournamentStandings,
  mutateDb,
  readDb,
  stripPrivateTournamentFields,
} from "@/lib/store";
import { liveControlSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await readDb();
  const tournament = db.tournaments.find((t) => t.slug === slug || t.id === slug);
  if (!tournament) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }

  const auth = await getSessionFromCookies();
  const isStaff = auth ? isStaffRole(auth.user.role) : false;

  const userTeamIds = auth
    ? db.teams
        .filter(
          (team) =>
            team.captainUserId === auth.user.id ||
            team.members.some((m) => m.userId === auth.user.id || m.ffUid === auth.user.ffUid)
        )
        .map((team) => team.id)
    : [];

  const isRegistered = userTeamIds.some((id) => tournament.registeredTeamIds.includes(id));

  // Server-side authorization gate for Room ID & Password
  const canViewRoomCreds = isStaff || (isRegistered && tournament.roomCredentials.released);

  const registeredTeams = db.teams
    .filter((team) => tournament.registeredTeamIds.includes(team.id))
    .map((t) => ({
      id: t.id,
      name: t.name,
      tag: t.tag,
      logoAccent: t.logoAccent,
      region: t.region,
      verified: t.verified,
      memberCount: t.members.length,
    }));

  const standings = getTournamentStandings(db, tournament);

  return NextResponse.json({
    tournament: {
      ...stripPrivateTournamentFields(tournament),
      registeredCount: tournament.registeredTeamIds.length,
    },
    registeredTeams,
    standings,
    isRegistered,
    roomCredentials: canViewRoomCreds ? tournament.roomCredentials : null,
  });
}

export async function PATCH(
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

  const parsed = liveControlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid tournament update payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const hasMetadataUpdate =
    d.title !== undefined ||
    d.subtitle !== undefined ||
    d.tier !== undefined ||
    d.game !== undefined ||
    d.format !== undefined ||
    d.entryFeeInr !== undefined ||
    d.prizePoolInr !== undefined ||
    d.maxSlots !== undefined ||
    d.coverImage !== undefined ||
    d.stage !== undefined ||
    d.qualifyTopN !== undefined ||
    d.rushTargetPts !== undefined ||
    d.maps !== undefined;

  if (hasMetadataUpdate && !isAdminRole(auth.user.role)) {
    return NextResponse.json(
      { error: "Admin role required to edit tournament details." },
      { status: 403 }
    );
  }

  const updated = await mutateDb((db) => {
    const t = db.tournaments.find((x) => x.slug === slug || x.id === slug);
    if (!t) return null;

    if (d.maxSlots !== undefined && d.maxSlots < t.registeredTeamIds.length) {
      return {
        error: `Cannot reduce slots below ${t.registeredTeamIds.length} registered squads.` as const,
      };
    }

    if (d.title !== undefined) t.title = d.title;
    if (d.subtitle !== undefined) t.subtitle = d.subtitle;
    if (d.tier !== undefined) t.tier = d.tier;
    if (d.game !== undefined) t.game = d.game;
    if (d.format !== undefined) t.format = d.format;
    if (d.entryFeeInr !== undefined) t.entryFeeInr = d.entryFeeInr;
    if (d.prizePoolInr !== undefined) {
      t.prizePoolInr = d.prizePoolInr;
      t.prizeBreakdown = [
        { label: "1st Place", amountInr: Math.round(d.prizePoolInr * 0.5) },
        { label: "2nd Place", amountInr: Math.round(d.prizePoolInr * 0.25) },
        { label: "3rd Place", amountInr: Math.round(d.prizePoolInr * 0.15) },
        { label: "MVP / Most Kills", amountInr: Math.round(d.prizePoolInr * 0.1) },
      ];
    }
    if (d.maxSlots !== undefined) t.maxSlots = d.maxSlots;
    if (d.coverImage !== undefined) {
      t.coverImage =
        d.coverImage.length > 0
          ? d.coverImage
          : t.tier === "CHAMPIONSHIP"
          ? "/images/tournament-finals.jpg"
          : "/images/tournament-scrims.jpg";
    }
    if (d.stage !== undefined) t.stage = d.stage;
    if (d.qualifyTopN !== undefined) t.qualifyTopN = d.qualifyTopN;
    if (d.rushTargetPts !== undefined) t.rushTargetPts = d.rushTargetPts;
    if (d.maps !== undefined) t.maps = d.maps;

    if (d.isLive !== undefined) {
      t.isLive = d.isLive;
      if (d.isLive && t.status === "OPEN") t.status = "LIVE";
      t.feed.unshift({
        id: `fd-${generateToken(4)}`,
        timestamp: new Date().toISOString(),
        type: "LIVE_STATUS",
        headline: d.isLive
          ? `${t.title} is now LIVE on Broadcast`
          : `Live broadcast ended for ${t.title}`,
      });
    }
    if (d.status !== undefined) {
      t.status = d.status;
      if (d.status !== "LIVE" && d.isLive === undefined) {
        t.isLive = false;
      }
    }
    if (d.streamUrl !== undefined) t.streamUrl = d.streamUrl;
    if (d.activeMatchNumber !== undefined) t.activeMatchNumber = d.activeMatchNumber;
    if (d.clearBooyahBanner) t.booyahBanner = null;
    if (d.announcement) {
      t.feed.unshift({
        id: `fd-${generateToken(4)}`,
        timestamp: new Date().toISOString(),
        type: "ADMIN_NOTE",
        headline: d.announcement,
      });
    }
    if (t.feed.length > 50) t.feed.length = 50;
    t.updatedAt = new Date().toISOString();

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      hasMetadataUpdate ? "TOURNAMENT_UPDATED" : "LIVE_STATE_UPDATED",
      "TOURNAMENT",
      t.id,
      hasMetadataUpdate
        ? `Updated tournament ${t.title} (status=${t.status}, format=${t.format}, slots=${t.maxSlots}).`
        : `Updated broadcast controls (isLive=${t.isLive}, status=${t.status}, match=${t.activeMatchNumber}).`
    );
    emitTournamentLiveSnapshot(db, t);
    return t;
  });

  if (!updated) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }
  if ("error" in updated) {
    return NextResponse.json({ error: updated.error }, { status: 400 });
  }
  return NextResponse.json({ tournament: stripPrivateTournamentFields(updated) });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  const { slug } = await context.params;
  const deleted = await mutateDb((db) => {
    const idx = db.tournaments.findIndex((x) => x.slug === slug || x.id === slug);
    if (idx === -1) return null;
    const [removed] = db.tournaments.splice(idx, 1);
    db.matchChats = db.matchChats.filter((m) => m.tournamentSlug !== removed.slug);
    db.povSubmissions = db.povSubmissions.filter((p) => p.tournamentSlug !== removed.slug);

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "TOURNAMENT_DELETED",
      "TOURNAMENT",
      removed.id,
      `Deleted tournament ${removed.title} (${removed.slug}).`
    );
    return { id: removed.id, slug: removed.slug };
  });

  if (!deleted) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, ...deleted });
}
