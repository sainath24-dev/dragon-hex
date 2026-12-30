import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { isAdminRole } from "@/lib/security";
import { mutateDb } from "@/lib/store";
import { ensureSystemVoiceChannels, hydrateVoiceChannels } from "@/lib/voice-channels";

const editChannelSchema = z.object({
  action: z.enum(["update", "clear_messages", "kick"]).optional(),
  name: z.string().trim().min(2).max(36).optional(),
  description: z.string().trim().max(140).optional(),
  category: z.enum(["FIND_TEAM", "CUSTOM_IDP", "PLAYER_ROOMS"]).optional(),
  preset: z.enum(["DUO", "TRIO", "SQUAD", "CUSTOM", "COMMUNITY"]).optional(),
  maxUsers: z.number().int().min(0).max(48).optional(),
  locked: z.boolean().optional(),
  slowmodeSec: z.number().int().min(0).max(120).optional(),
  userId: z.string().trim().max(64).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = editChannelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid channel update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const isAdmin = isAdminRole(auth.user.role);

  const outcome = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    const ch = db.voiceChannels.find((c) => c.id === id);
    if (!ch) return { status: 404 as const, error: "Channel not found." };

    const isOwner = ch.ownerId === auth.user.id;
    if (!isAdmin && !isOwner) {
      return { status: 403 as const, error: "Only admins or the channel creator can edit this channel." };
    }

    if (d.action === "clear_messages") {
      if (!isAdmin) return { status: 403 as const, error: "Only admins can clear channel messages." };
      db.voiceMessages = (db.voiceMessages ?? []).filter((m) => m.channelId !== id);
      broadcastVoiceEvent({ type: "sync" });
      const hydrated = hydrateVoiceChannels(db);
      return { status: 200 as const, channels: hydrated, cleared: true };
    }

    if (d.action === "kick") {
      if (!isAdmin && !isOwner) return { status: 403 as const, error: "Forbidden." };
      if (!d.userId) return { status: 400 as const, error: "Missing userId." };
      ch.participants = ch.participants.filter((p) => p.userId !== d.userId);
      const hydrated = hydrateVoiceChannels(db);
      broadcastVoiceEvent({ type: "channels", channels: hydrated });
      return { status: 200 as const, channels: hydrated };
    }

    if (d.name !== undefined) ch.name = d.name;
    if (d.description !== undefined) ch.description = d.description;
    if (d.preset !== undefined) ch.preset = d.preset;
    if (d.maxUsers !== undefined && ch.kind === "VOICE") ch.maxUsers = Math.max(2, d.maxUsers);
    if (isAdmin) {
      if (d.category !== undefined) ch.category = d.category;
      if (d.locked !== undefined) ch.locked = d.locked;
      if (d.slowmodeSec !== undefined) ch.slowmodeSec = d.slowmodeSec;
    }

    const hydrated = hydrateVoiceChannels(db);
    broadcastVoiceEvent({ type: "channels", channels: hydrated });
    return {
      status: 200 as const,
      channel: hydrated.find((c) => c.id === id) ?? ch,
      channels: hydrated,
    };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(outcome);
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const outcome = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    const idx = db.voiceChannels.findIndex((c) => c.id === id);
    if (idx === -1) return { status: 404 as const, error: "Channel not found." };
    const ch = db.voiceChannels[idx];
    if (ch.isSystem && !isAdminRole(auth.user.role)) {
      return { status: 403 as const, error: "Only admins can delete default channels." };
    }
    if (ch.ownerId !== auth.user.id && !isAdminRole(auth.user.role)) {
      return { status: 403 as const, error: "Only the channel creator or an admin can delete this room." };
    }
    db.voiceChannels.splice(idx, 1);
    db.voiceMessages = db.voiceMessages.filter((m) => m.channelId !== id);
    const hydrated = hydrateVoiceChannels(db);
    broadcastVoiceEvent({ type: "channels", channels: hydrated });
    return { status: 200 as const, ok: true, channels: hydrated };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ ok: true, channels: outcome.channels });
}
