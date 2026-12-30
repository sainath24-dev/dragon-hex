import { subscribeChatMessages } from "@/lib/realtime";
import { isSupabaseBackend, readDb, readDbVersion } from "@/lib/store";
import type { MatchChatMessage } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await readDb();
  const hydrateChat = (src: typeof db, list: MatchChatMessage[]) => {
    const userMap = new Map(src.users.map((u) => [u.id, u]));
    return list.map((m) => {
      const u = userMap.get(m.senderId);
      return u
        ? { ...m, senderIgn: u.ign || m.senderIgn, senderAvatarUrl: u.avatarUrl || undefined }
        : m;
    });
  };
  const initial = hydrateChat(
    db,
    db.matchChats.filter((m) => m.tournamentSlug === slug).slice(-50)
  );

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let poller: ReturnType<typeof setInterval> | null = null;
  let closed = false;
  let lastVersion = isSupabaseBackend() ? await readDbVersion() : 0;
  const seenIds = new Set(initial.map((m) => m.id));

  const cleanup = () => {
    closed = true;
    if (heartbeat) clearInterval(heartbeat);
    if (poller) clearInterval(poller);
    if (unsubscribe) unsubscribe();
  };

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: {
        type: "init" | "message";
        messages?: MatchChatMessage[];
        message?: MatchChatMessage;
      }) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          cleanup();
        }
      };

      send({ type: "init", messages: initial });

      unsubscribe = subscribeChatMessages(slug, (message) => {
        if (seenIds.has(message.id)) return;
        seenIds.add(message.id);
        send({ type: "message", message });
      });

      if (isSupabaseBackend()) {
        poller = setInterval(async () => {
          if (closed) return;
          try {
            const v = await readDbVersion();
            if (v > 0 && v !== lastVersion) {
              lastVersion = v;
              const freshDb = await readDb();
              const freshMsgs = hydrateChat(
                freshDb,
                freshDb.matchChats
                  .filter((m) => m.tournamentSlug === slug)
                  .slice(-50)
              );
              for (const m of freshMsgs) {
                if (!seenIds.has(m.id)) {
                  seenIds.add(m.id);
                  send({ type: "message", message: m });
                }
              }
            }
          } catch {
            // Keep stream open
          }
        }, 2500);
      }

      heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          cleanup();
        }
      }, 20000);

      request.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Closed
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
