import { subscribeTournamentUpdates, type LiveTournamentPayload } from "@/lib/realtime";
import { buildMatchesSummary, getTournamentStandings, readDb } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Server-Sent Events (SSE) stream pushing public real-time standings, Booyah banners,
 * and broadcast status updates to `/live/[slug]`, `/tournaments/[slug]`, and OBS overlays.
 * Never leaks private room credentials, emails, or phone numbers.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = readDb();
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

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: LiveTournamentPayload) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          // Stream closed
        }
      };

      // Send initial snapshot immediately
      send({
        slug: tournament.slug,
        tournamentId: tournament.id,
        title: tournament.title,
        tier: tournament.tier,
        format: tournament.format,
        prizePoolInr: tournament.prizePoolInr,
        maps: tournament.maps,
        matchesSummary: buildMatchesSummary(db, tournament),
        isLive: tournament.isLive,
        status: tournament.status,
        activeMatchNumber: tournament.activeMatchNumber,
        streamUrl: tournament.streamUrl,
        standings: getTournamentStandings(db, tournament),
        feed: tournament.feed.slice(0, 20),
        booyahBanner: tournament.booyahBanner ?? null,
        updatedAt: tournament.updatedAt,
      });

      unsubscribe = subscribeTournamentUpdates(tournament.slug, send);

      // Keepalive comment every 20s to prevent idle proxy drops
      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          if (heartbeat) clearInterval(heartbeat);
        }
      }, 20000);

      request.signal.addEventListener("abort", () => {
        if (heartbeat) clearInterval(heartbeat);
        if (unsubscribe) unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      if (unsubscribe) unsubscribe();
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
