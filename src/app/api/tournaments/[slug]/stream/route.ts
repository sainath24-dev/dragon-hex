import { subscribeTournamentUpdates, type LiveTournamentPayload } from "@/lib/realtime";
import {
  buildMatchesSummary,
  getTournamentStandings,
  isSupabaseBackend,
  readDb,
  readDbVersion,
} from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Server-Sent Events (SSE) stream pushing public real-time standings, Booyah banners,
 * and broadcast status updates to `/live/[slug]`, `/tournaments/[slug]`, and OBS overlays.
 * In local mode: instant EventEmitter push.
 * In Supabase mode: EventEmitter + 2.5s version poll so multiple serverless instances stay synced.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await readDb();
  const tournament = db.tournaments.find((t) => t.slug === slug || t.id === slug);

  if (!tournament) {
    return new Response(JSON.stringify({ error: "Tournament not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let poller: ReturnType<typeof setInterval> | null = null;
  let closed = false;
  let lastVersion = isSupabaseBackend() ? await readDbVersion() : 0;
  let lastUpdatedAt = tournament.updatedAt;

  const cleanup = () => {
    closed = true;
    if (heartbeat) clearInterval(heartbeat);
    if (poller) clearInterval(poller);
    if (unsubscribe) unsubscribe();
  };

  const toPayload = (
    snapDb: typeof db,
    snapTrn: typeof tournament
  ): LiveTournamentPayload => ({
    slug: snapTrn.slug,
    tournamentId: snapTrn.id,
    title: snapTrn.title,
    tier: snapTrn.tier,
    format: snapTrn.format,
    prizePoolInr: snapTrn.prizePoolInr,
    maps: snapTrn.maps,
    matchesSummary: buildMatchesSummary(snapDb, snapTrn),
    isLive: snapTrn.isLive,
    status: snapTrn.status,
    activeMatchNumber: snapTrn.activeMatchNumber,
    streamUrl: snapTrn.streamUrl,
    standings: getTournamentStandings(snapDb, snapTrn),
    feed: snapTrn.feed.slice(0, 20),
    booyahBanner: snapTrn.booyahBanner ?? null,
    updatedAt: snapTrn.updatedAt,
  });

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: LiveTournamentPayload) => {
        if (closed) return;
        try {
          lastUpdatedAt = payload.updatedAt;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          cleanup();
        }
      };

      send(toPayload(db, tournament));

      unsubscribe = subscribeTournamentUpdates(tournament.slug, send);

      if (isSupabaseBackend()) {
        poller = setInterval(async () => {
          if (closed) return;
          try {
            const v = await readDbVersion();
            if (v > 0 && v !== lastVersion) {
              lastVersion = v;
              const freshDb = await readDb();
              const freshTrn = freshDb.tournaments.find(
                (t) => t.slug === tournament.slug || t.id === tournament.id
              );
              if (freshTrn && freshTrn.updatedAt !== lastUpdatedAt) {
                send(toPayload(freshDb, freshTrn));
              }
            }
          } catch {
            // Keep stream open across transient network blips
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
