import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { generateToken } from "@/lib/security";
import { addAuditLog, emitTournamentLiveSnapshot, mutateDb } from "@/lib/store";
import { roomCredentialsSchema } from "@/lib/validation";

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

  const parsed = roomCredentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid room credentials" },
      { status: 400 }
    );
  }

  const updated = await mutateDb((db) => {
    const t = db.tournaments.find((x) => x.slug === slug || x.id === slug);
    if (!t) return null;
    const now = new Date().toISOString();
    t.roomCredentials = {
      ...parsed.data,
      releasedAt: parsed.data.released ? now : undefined,
    };
    if (parsed.data.released) {
      t.feed.unshift({
        id: `fd-${generateToken(4)}`,
        timestamp: now,
        type: "ROOM_RELEASE",
        headline: "Room ID & Password released to verified squads",
        detail: "Open your Player Dashboard or Tournament Room Vault to copy credentials.",
      });
    }
    t.updatedAt = now;
    // Never log room password in audit log!
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      parsed.data.released ? "ROOM_RELEASED" : "ROOM_LOCKED",
      "TOURNAMENT",
      t.id,
      parsed.data.released
        ? "Released room credentials to registered teams."
        : "Locked/updated room credentials."
    );
    emitTournamentLiveSnapshot(db, t);
    return t.roomCredentials;
  });

  if (!updated) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }
  return NextResponse.json({ roomCredentials: updated });
}
