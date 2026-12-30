import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { mutateDb } from "@/lib/store";
import { voicePresenceSchema } from "@/lib/validation";
import { ensureSystemVoiceChannels, pruneStaleVoiceParticipants } from "@/lib/voice-channels";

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

    const now = new Date().toISOString();
    const existing = target.participants.find((p) => p.userId === auth.user.id);

    if (action === "heartbeat" || action === "mute") {
      if (existing) {
        existing.lastSeenAt = now;
        if (action === "mute") existing.muted = muted;
        broadcastVoiceEvent({ type: "channels", channels: db.voiceChannels });
      }
      return { status: 200 as const, channel: target, channels: db.voiceChannels };
    }

    // Remove user from any other voice room first (single active voice channel like Discord)
    for (const ch of db.voiceChannels) {
      if (ch.id !== target.id) {
        ch.participants = ch.participants.filter((p) => p.userId !== auth.user.id);
      }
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
        muted: false,
        joinedAt: now,
        lastSeenAt: now,
      });
    } else {
      existing.lastSeenAt = now;
      existing.muted = muted;
    }

    broadcastVoiceEvent({ type: "channels", channels: db.voiceChannels });
    return { status: 200 as const, channel: target, channels: db.voiceChannels };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ channel: outcome.channel, channels: outcome.channels });
}
