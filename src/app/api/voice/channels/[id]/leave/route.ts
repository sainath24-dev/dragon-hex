import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { mutateDb } from "@/lib/store";
import { ensureSystemVoiceChannels, pruneStaleVoiceParticipants } from "@/lib/voice-channels";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const channels = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    pruneStaleVoiceParticipants(db);
    for (const ch of db.voiceChannels) {
      if (ch.id === id || id === "all") {
        ch.participants = ch.participants.filter((p) => p.userId !== auth.user.id);
      }
    }
    broadcastVoiceEvent({ type: "channels", channels: db.voiceChannels });
    return db.voiceChannels;
  });

  return NextResponse.json({ ok: true, channels });
}
