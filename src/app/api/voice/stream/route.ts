import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { subscribeVoiceEvents } from "@/lib/realtime";
import { isSupabaseBackend, mutateDb, readDb, readDbVersion } from "@/lib/store";
import {
  ensureSystemVoiceChannels,
  getVoiceServerSnapshot,
  hasStaleOrExpiredVoiceState,
  hydrateVoiceChannels,
  hydrateVoiceMessages,
  pruneStaleVoiceParticipants,
} from "@/lib/voice-channels";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const db = await readDb();
  const needsWrite =
    !db.voiceChannels ||
    !db.voiceMessages ||
    hasStaleOrExpiredVoiceState(db) ||
    ["sys-find-team-chat", "sys-custom-idp-chat", "sys-find-team-voice", "sys-custom-idp-voice"].some(
      (sysId) => !(db.voiceChannels ?? []).some((c) => c.id === sysId)
    );

  const initialChannels = needsWrite
    ? await mutateDb((draft) => {
        ensureSystemVoiceChannels(draft);
        pruneStaleVoiceParticipants(draft);
        return hydrateVoiceChannels(draft);
      })
    : hydrateVoiceChannels(db);

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let poller: ReturnType<typeof setInterval> | undefined;
  let closed = false;
  let lastVersion = isSupabaseBackend() ? await readDbVersion() : 0;
  const seenMsgIds = new Set<string>();

  const cleanup = () => {
    closed = true;
    if (heartbeat) clearInterval(heartbeat);
    if (poller) clearInterval(poller);
    unsubscribe?.();
  };

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          cleanup();
        }
      };

      send({ type: "channels", channels: initialChannels });

      unsubscribe = subscribeVoiceEvents((event) => {
        if (event.type === "message") {
          if (seenMsgIds.has(event.message.id)) return;
          seenMsgIds.add(event.message.id);
        }
        send(event);
      });

      if (isSupabaseBackend()) {
        poller = setInterval(async () => {
          if (closed) return;
          try {
            const v = await readDbVersion();
            if (v > 0 && v !== lastVersion) {
              lastVersion = v;
              const freshDb = await readDb();
              ensureSystemVoiceChannels(freshDb);
              send({ type: "channels", channels: hydrateVoiceChannels(freshDb) });
              send({ type: "server", server: getVoiceServerSnapshot(freshDb) });
              for (const m of hydrateVoiceMessages(freshDb, freshDb.voiceMessages.slice(-60))) {
                if (!seenMsgIds.has(m.id)) {
                  seenMsgIds.add(m.id);
                  send({ type: "message", channelId: m.channelId, message: m });
                }
              }
              // Prompt clients to refresh active channel so edits & deletes propagate across lambdas
              send({ type: "sync" });
            }
          } catch {
            // Keep stream open
          }
        }, 4000);
      }

      heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          cleanup();
        }
      }, 20_000);

      request.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
