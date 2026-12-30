import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { generateToken } from "@/lib/security";
import { mutateDb, readDb } from "@/lib/store";
import { ensureVoiceServerConfig, getVoiceServerSnapshot } from "@/lib/voice-channels";

export const dynamic = "force-dynamic";

const serverPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_server"),
    serverName: z.string().trim().min(2).max(40),
    welcomeNote: z.string().trim().max(160).default(""),
  }),
  z.object({
    action: z.literal("create_role"),
    name: z.string().trim().min(1).max(24),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#5865f2"),
    priority: z.number().int().min(1).max(100).default(25),
  }),
  z.object({
    action: z.literal("update_role"),
    roleId: z.string().trim().min(2).max(64),
    name: z.string().trim().min(1).max(24).optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    priority: z.number().int().min(1).max(100).optional(),
  }),
  z.object({
    action: z.literal("delete_role"),
    roleId: z.string().trim().min(2).max(64),
  }),
  z.object({
    action: z.literal("set_member_roles"),
    userId: z.string().trim().min(2).max(64),
    roleIds: z.array(z.string().trim().min(1).max(64)).max(12),
  }),
  z.object({
    action: z.literal("set_site_role"),
    userId: z.string().trim().min(2).max(64),
    role: z.enum(["PLAYER", "CAPTAIN", "SCORER"]),
  }),
]);

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;
  const db = await readDb();
  return NextResponse.json({ server: getVoiceServerSnapshot(db) });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = serverPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid server update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const outcome = await mutateDb((db) => {
    ensureVoiceServerConfig(db);
    const srv = db.voiceServer!;

    if (d.action === "update_server") {
      srv.serverName = d.serverName;
      srv.welcomeNote = d.welcomeNote;
    } else if (d.action === "create_role") {
      if (srv.roles.length >= 20) {
        return { status: 400 as const, error: "Maximum 20 server roles allowed." };
      }
      srv.roles.push({
        id: `role-${generateToken(4)}`,
        name: d.name,
        color: d.color,
        priority: d.priority,
      });
    } else if (d.action === "update_role") {
      const role = srv.roles.find((r) => r.id === d.roleId);
      if (!role) return { status: 404 as const, error: "Role not found." };
      if (d.name !== undefined) role.name = d.name;
      if (d.color !== undefined) role.color = d.color;
      if (d.priority !== undefined) role.priority = d.priority;
    } else if (d.action === "delete_role") {
      srv.roles = srv.roles.filter((r) => r.id !== d.roleId);
      for (const uid of Object.keys(srv.memberRoleIds)) {
        srv.memberRoleIds[uid] = (srv.memberRoleIds[uid] ?? []).filter((id) => id !== d.roleId);
      }
    } else if (d.action === "set_member_roles") {
      const validIds = new Set(srv.roles.map((r) => r.id));
      srv.memberRoleIds[d.userId] = Array.from(new Set(d.roleIds.filter((id) => validIds.has(id))));
    } else if (d.action === "set_site_role") {
      const target = db.users.find((u) => u.id === d.userId);
      if (!target) return { status: 404 as const, error: "Member not found." };
      if (target.role === "ADMIN" || target.role === "SUPER_ADMIN") {
        return { status: 403 as const, error: "Cannot change an admin's account role here." };
      }
      target.role = d.role;
      target.updatedAt = new Date().toISOString();
    }

    const snap = getVoiceServerSnapshot(db);
    broadcastVoiceEvent({ type: "server", server: snap });
    return { status: 200 as const, server: snap };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ server: outcome.server });
}
