import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { normalizeLobby } from "@/lib/lobbies";
import { generateToken } from "@/lib/security";
import { addAuditLog, mutateDb } from "@/lib/store";
import { lobbyCreateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = lobbyCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lobby details" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const slugBase = d.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 44);

  const created = await mutateDb((db) => {
    const slot = {
      id: `lby-${generateToken(5)}`,
      slug: `${slugBase}-${generateToken(2)}`,
      category: d.category,
      gameMode: d.gameMode,
      format: d.format,
      title: d.title,
      dateLabel: d.dateLabel,
      timeIst: d.timeIst,
      mapRotation: d.mapRotation,
      matchesCount: d.matchesCount,
      rushTargetPts: d.category === "CHAMPION_RUSH" ? d.rushTargetPts ?? 110 : d.rushTargetPts,
      entryFeeInr: d.entryFeeInr,
      prizePoolInr: d.prizePoolInr,
      maxSlots: d.maxSlots,
      bookedTeamIds: [],
      entries: [],
      status: d.status,
      tier: d.tier,
      roomReleaseNote: d.roomReleaseNote,
      rulesSummary: d.rulesSummary,
      gunAttributes: d.gunAttributes,
      characterSkills: d.characterSkills,
      loadout: d.loadout,
      coverImage: d.coverImage || undefined,
    };
    db.scrimSlots.unshift(slot);
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "LOBBY_CREATED",
      d.category,
      slot.id,
      `Created ${d.category} (${d.gameMode} ${d.format}): ${slot.title}.`
    );
    return normalizeLobby(slot);
  });

  return NextResponse.json({ slot: created }, { status: 201 });
}
