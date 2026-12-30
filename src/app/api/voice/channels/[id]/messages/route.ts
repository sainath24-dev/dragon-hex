import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { broadcastVoiceEvent, checkChannelSlowmode, setChannelTyping } from "@/lib/realtime";
import { generateToken, isStaffRole } from "@/lib/security";
import { mutateDb, readDb } from "@/lib/store";
import { voiceChannelMessageSchema } from "@/lib/validation";
import { ensureSystemVoiceChannels, hydrateVoiceMessages } from "@/lib/voice-channels";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const db = await readDb();
  const messages = hydrateVoiceMessages(
    db,
    (db.voiceMessages ?? []).filter((m) => m.channelId === id).slice(-100)
  );

  return NextResponse.json({ messages });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(`voice-msg:${getClientIp(request)}`, 40, 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = voiceChannelMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message" },
      { status: 400 }
    );
  }

  const outcome = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    const ch = db.voiceChannels.find((c) => c.id === id);
    if (!ch) return { status: 404 as const, error: "Channel not found." };
    if (ch.locked && !isStaffRole(auth.user.role)) {
      return { status: 403 as const, error: "This channel is locked by an admin." };
    }
    if (ch.slowmodeSec && ch.slowmodeSec > 0 && !isStaffRole(auth.user.role)) {
      const wait = checkChannelSlowmode(id, auth.user.id, ch.slowmodeSec);
      if (wait > 0) {
        return {
          status: 429 as const,
          error: `Slowmode active — wait ${wait}s before sending another message.`,
        };
      }
    }

    const message = {
      id: `vmsg-${generateToken(5)}`,
      channelId: id,
      senderId: auth.user.id,
      senderIgn: auth.user.ign,
      senderRole: auth.user.role,
      senderAvatarUrl: auth.user.avatarUrl || undefined,
      body: parsed.data.body,
      ...(parsed.data.replyToId
        ? {
            replyToId: parsed.data.replyToId,
            replyToIgn: parsed.data.replyToIgn,
            replyToSnippet: parsed.data.replyToSnippet,
          }
        : {}),
      timestamp: new Date().toISOString(),
    };
    db.voiceMessages.push(message);
    if (db.voiceMessages.length > 1000) {
      db.voiceMessages = db.voiceMessages.slice(-1000);
    }
    setChannelTyping(id, auth.user.id, auth.user.ign, false);
    broadcastVoiceEvent({ type: "message", channelId: id, message });
    return { status: 201 as const, message };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ message: outcome.message }, { status: 201 });
}
