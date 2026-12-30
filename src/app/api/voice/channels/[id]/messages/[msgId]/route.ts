import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { isStaffRole } from "@/lib/security";
import { mutateDb } from "@/lib/store";
import { voiceChannelMessageEditSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; msgId: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id, msgId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = voiceChannelMessageEditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message" },
      { status: 400 }
    );
  }

  const outcome = await mutateDb((db) => {
    const msg = (db.voiceMessages ?? []).find((m) => m.id === msgId && m.channelId === id);
    if (!msg) return { status: 404 as const, error: "Message not found." };
    if (msg.senderId !== auth.user.id) {
      return { status: 403 as const, error: "You can only edit your own messages." };
    }
    msg.body = parsed.data.body;
    msg.editedAt = new Date().toISOString();
    const hydrated = {
      ...msg,
      senderIgn: auth.user.ign || msg.senderIgn,
      senderAvatarUrl: auth.user.avatarUrl || undefined,
    };
    broadcastVoiceEvent({ type: "message_update", channelId: id, message: hydrated });
    return { status: 200 as const, message: hydrated };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ message: outcome.message });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; msgId: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id, msgId } = await context.params;
  const outcome = await mutateDb((db) => {
    const list = db.voiceMessages ?? [];
    const idx = list.findIndex((m) => m.id === msgId && m.channelId === id);
    if (idx === -1) return { status: 404 as const, error: "Message not found." };
    const msg = list[idx];
    if (msg.senderId !== auth.user.id && !isStaffRole(auth.user.role)) {
      return { status: 403 as const, error: "You can only delete your own messages." };
    }
    list.splice(idx, 1);
    broadcastVoiceEvent({ type: "message_delete", channelId: id, messageId: msgId });
    return { status: 200 as const, ok: true };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ ok: true });
}
