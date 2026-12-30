import { NextResponse } from "next/server";
import { z } from "zod";
import { destroyUserSessions, requireAdmin } from "@/lib/auth";
import { sanitizeUserPublic } from "@/lib/security";
import { addAuditLog, mutateDb } from "@/lib/store";

const patchPlayerSchema = z.object({
  verified: z.boolean().optional(),
  banned: z.boolean().optional(),
  banReason: z.string().trim().max(200).optional(),
  role: z.enum(["PLAYER", "CAPTAIN", "SCORER", "ADMIN"]).optional(),
});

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

  const parsed = patchPlayerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const user = db.users.find((u) => u.id === id);
    if (!user) return null;
    if (user.role === "SUPER_ADMIN" && auth.user.role !== "SUPER_ADMIN") {
      return { forbidden: true as const };
    }
    if (parsed.data.verified !== undefined) user.verified = parsed.data.verified;
    if (parsed.data.banned !== undefined) {
      user.banned = parsed.data.banned;
      user.banReason = parsed.data.banReason;
    }
    if (parsed.data.role !== undefined) {
      const nextRole = parsed.data.role;
      // Super Admins can assign any role up to ADMIN.
      // Regular Admins can manage Players, Captains, and Lobby Hosts (SCORER), never ADMINs.
      if (auth.user.role === "SUPER_ADMIN") {
        user.role = nextRole;
      } else if (
        user.role !== "ADMIN" &&
        user.role !== "SUPER_ADMIN" &&
        (nextRole === "PLAYER" || nextRole === "CAPTAIN" || nextRole === "SCORER")
      ) {
        user.role = nextRole;
      } else {
        return { forbidden: true as const };
      }
    }
    user.updatedAt = new Date().toISOString();

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      parsed.data.banned ? "PLAYER_BANNED" : "PLAYER_UPDATED",
      "USER",
      user.id,
      `Updated player ${user.ign} (verified=${user.verified}, banned=${user.banned}).`
    );
    return user;
  });

  if (!updated) return NextResponse.json({ error: "Player not found" }, { status: 404 });
  if ("forbidden" in updated) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Immediately revoke all active sessions if user is banned
  if (parsed.data.banned === true) {
    await destroyUserSessions(id);
  }

  return NextResponse.json({ player: sanitizeUserPublic(updated, true) });
}
