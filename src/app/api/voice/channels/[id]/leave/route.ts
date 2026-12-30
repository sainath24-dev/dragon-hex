import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { mutateDb } from "@/lib/store";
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
  const channels = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    pruneStaleVoiceParticipants(db);

    const emptiedIds: string[] = [];
    for (const ch of db.voiceChannels) {
      if (ch.id === id || id === "all") {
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

    const hydrated = hydrateVoiceChannels(db);
    broadcastVoiceEvent({ type: "channels", channels: hydrated });
    return hydrated;
  });

  return NextResponse.json({ ok: true, channels });
}
