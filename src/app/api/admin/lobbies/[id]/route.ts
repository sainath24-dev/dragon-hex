import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { normalizeLobby } from "@/lib/lobbies";
import { addAuditLog, mutateDb } from "@/lib/store";
import { lobbyUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = lobbyUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const outcome = await mutateDb((db) => {
    const slot = db.scrimSlots.find((s) => s.id === id);
    if (!slot) return null;
    Object.assign(slot, parsed.data);
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "LOBBY_UPDATED",
      slot.category || "SCRIMS",
      slot.id,
      `Updated lobby ${slot.title}.`
    );
    return normalizeLobby(slot);
  });

  if (!outcome) {
    return NextResponse.json({ error: "Lobby not found" }, { status: 404 });
  }
  return NextResponse.json({ slot: outcome });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const deleted = await mutateDb((db) => {
    const idx = db.scrimSlots.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    const [removed] = db.scrimSlots.splice(idx, 1);
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "LOBBY_DELETED",
      removed.category || "SCRIMS",
      removed.id,
      `Deleted lobby ${removed.title}.`
    );
    return removed.id;
  });

  if (!deleted) {
    return NextResponse.json({ error: "Lobby not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, id: deleted });
}
