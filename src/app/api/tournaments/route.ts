import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { OFFICIAL_FFWS_PRESET } from "@/lib/scoring";
import { generateToken } from "@/lib/security";
import { addAuditLog, getTournamentStandings, mutateDb, readDb, stripPrivateTournamentFields } from "@/lib/store";
import { createTournamentSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const format = searchParams.get("format");
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const db = await readDb();
  let list = db.tournaments;
  if (status && status !== "ALL") {
    list = list.filter((t) => t.status === status);
  }
  if (format && format !== "ALL") {
    list = list.filter((t) => t.format === format);
  }
  if (q) {
    list = list.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.tier.toLowerCase().includes(q)
    );
  }

  const tournaments = list.map((t) => ({
    ...stripPrivateTournamentFields(t),
    registeredCount: t.registeredTeamIds.length,
    topStandings: getTournamentStandings(db, t).slice(0, 3),
  }));

  return NextResponse.json({ tournaments });
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createTournamentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid tournament fields" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const baseSlug = d.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
  const slug = `${baseSlug}-${generateToken(2)}`;
  const now = new Date().toISOString();

  const created = await mutateDb((db) => {
    const newTournament = {
      id: `trn-${generateToken(5)}`,
      slug,
      title: d.title,
      subtitle: d.subtitle,
      tier: d.tier,
      game: d.game,
      format: d.format,
      status: "OPEN" as const,
      entryFeeInr: d.entryFeeInr,
      prizePoolInr: d.prizePoolInr,
      prizeBreakdown: [
        { label: "1st Place", amountInr: Math.round(d.prizePoolInr * 0.5) },
        { label: "2nd Place", amountInr: Math.round(d.prizePoolInr * 0.25) },
        { label: "3rd Place", amountInr: Math.round(d.prizePoolInr * 0.15) },
        { label: "MVP / Most Kills", amountInr: Math.round(d.prizePoolInr * 0.1) },
      ],
      maxSlots: d.maxSlots,
      startAt: d.startAt,
      endAt: d.endAt,
      coverImage:
        d.coverImage && d.coverImage.length > 0
          ? d.coverImage
          : d.tier === "CHAMPIONSHIP"
          ? "/images/tournament-finals.jpg"
          : "/images/tournament-scrims.jpg",
      streamUrl: d.streamUrl,
      isLive: false,
      activeMatchNumber: 1,
      pointsPreset: OFFICIAL_FFWS_PRESET,
      rules:
        d.rules && d.rules.length > 0
          ? d.rules
          : [
              "Mobile devices only. Emulators, scripts, and unauthorized tools lead to instant DQ.",
              "Official FFWS scoring: 1st = 12, 2nd = 9, 3rd = 8 ... 10th = 1; 1 Kill = 1 Pt.",
              "Prizes are distributed directly by tournament admins after match verification.",
            ],
      maps: d.maps,
      roomCredentials: {
        roomId: "PENDING",
        roomPassword: "LOCKED",
        released: false,
        serverRegion: "India",
        checkInNote: "Check in 10 minutes before match start.",
      },
      registeredTeamIds: [],
      stage: d.stage || "OPEN",
      qualifyTopN: d.qualifyTopN ?? 0,
      rushTargetPts: d.rushTargetPts ?? 0,
      matches: d.maps.map((map, i) => ({
        id: `m-${generateToken(4)}-${i + 1}`,
        matchNumber: i + 1,
        map,
        status: "SCHEDULED" as const,
        results: [],
      })),
      feed: [
        {
          id: `fd-${generateToken(4)}`,
          timestamp: now,
          type: "ADMIN_NOTE" as const,
          headline: `Registration opened for ${d.title}.`,
        },
      ],
      booyahBanner: null,
      createdAt: now,
      updatedAt: now,
    };
    db.tournaments.unshift(newTournament);
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "TOURNAMENT_CREATED",
      "TOURNAMENT",
      newTournament.id,
      `Created tournament ${newTournament.title}.`
    );
    return newTournament;
  });

  return NextResponse.json({ tournament: stripPrivateTournamentFields(created) }, { status: 201 });
}
