import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { isStaffRole } from "@/lib/security";
import { mutateDb } from "@/lib/store";
import { voicePresenceSchema } from "@/lib/validation";
import {
  deleteChannelIfEmptyPlayerVoice,
  ensureSystemVoiceChannels,
  hydrateVoiceChannels,
  pruneStaleVoiceParticipants,
} from "@/lib/voice-channels";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = voicePresenceSchema.safeParse(body);
  const action = parsed.success ? parsed.data.action : "join";
  const muted = parsed.success ? Boolean(parsed.data.muted) : false;

  const outcome = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    pruneStaleVoiceParticipants(db);

    const target = db.voiceChannels.find((c) => c.id === id);
    if (!target) return { status: 404 as const, error: "Voice channel not found." };
    if (target.kind !== "VOICE") {
      return { status: 400 as const, error: "Cannot join voice on a text-only channel." };
    }
    if (target.locked && !isStaffRole(auth.user.role)) {
      return { status: 403 as const, error: "This voice channel is locked by an admin." };
    }

    const now = new Date().toISOString();
    const existing = target.participants.find((p) => p.userId === auth.user.id);

    if (action === "heartbeat" || action === "mute") {
      if (existing) {
        existing.lastSeenAt = now;
        existing.ign = auth.user.ign;
        existing.avatarUrl = auth.user.avatarUrl || undefined;
        if (action === "mute") existing.muted = muted;
        const hydrated = hydrateVoiceChannels(db);
        broadcastVoiceEvent({ type: "channels", channels: hydrated });
        return {
          status: 200 as const,
          channel: hydrated.find((c) => c.id === target.id) ?? target,
          channels: hydrated,
        };
      }
      const hydrated = hydrateVoiceChannels(db);
      return {
        status: 200 as const,
        channel: hydrated.find((c) => c.id === target.id) ?? target,
        channels: hydrated,
      };
    }

    // Remove user from any other voice room first (single active voice channel like Discord)
    const emptiedIds: string[] = [];
    for (const ch of db.voiceChannels) {
      if (ch.id !== target.id) {
        const before = ch.participants.length;
        ch.participants = ch.participants.filter((p) => p.userId !== auth.user.id);
        if (before > 0 && ch.participants.length === 0) {
          emptiedIds.push(ch.id);
        }
      }
    }
    for (const emptiedId of emptiedIds) {
      deleteChannelIfEmptyPlayerVoice(db, emptiedId);
    }

    if (!existing) {
      if (target.maxUsers > 0 && target.participants.length >= target.maxUsers) {
        return {
          status: 409 as const,
          error: `Channel is full (${target.participants.length}/${target.maxUsers}).`,
        };
      }
      target.participants.push({
        userId: auth.user.id,
        ign: auth.user.ign,
        role: auth.user.role,
        avatarUrl: auth.user.avatarUrl || undefined,
        muted: false,
        joinedAt: now,
        lastSeenAt: now,
      });
    } else {
      existing.lastSeenAt = now;
      existing.ign = auth.user.ign;
      existing.avatarUrl = auth.user.avatarUrl || undefined;
      existing.muted = muted;
    }

    const hydrated = hydrateVoiceChannels(db);
    broadcastVoiceEvent({ type: "channels", channels: hydrated });
    return {
      status: 200 as const,
      channel: hydrated.find((c) => c.id === target.id) ?? target,
      channels: hydrated,
    };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ channel: outcome.channel, channels: outcome.channels });
}
