import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { isAdminRole } from "@/lib/security";
import { mutateDb } from "@/lib/store";
import { ensureSystemVoiceChannels, hydrateVoiceChannels } from "@/lib/voice-channels";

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
    if (ch.isSystem) {
      return { status: 403 as const, error: "Pre-built server channels cannot be deleted." };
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
