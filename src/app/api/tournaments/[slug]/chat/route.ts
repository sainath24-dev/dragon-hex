import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { broadcastChatMessage } from "@/lib/realtime";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { generateToken } from "@/lib/security";
import { mutateDb, readDb } from "@/lib/store";
import { chatMessageSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await readDb();
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const messages = db.matchChats
    .filter((m) => m.tournamentSlug === slug)
    .slice(-60)
    .map((m) => {
      const u = userMap.get(m.senderId);
      return u
        ? { ...m, senderIgn: u.ign || m.senderIgn, senderAvatarUrl: u.avatarUrl || undefined }
        : m;
    });
  return NextResponse.json({ messages });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const rl = checkRateLimit(`chat:${getClientIp(request)}`, 25, 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { slug } = await context.params;
  const db = await readDb();
  const tournament = db.tournaments.find((t) => t.slug === slug);
  if (!tournament) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = chatMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message" },
      { status: 400 }
    );
  }

  const msg = await mutateDb((draft) => {
    const newMsg = {
      id: `msg-${generateToken(5)}`,
      tournamentSlug: slug,
      senderId: auth.user.id,
      senderIgn: auth.user.ign,
      senderRole: auth.user.role,
      senderAvatarUrl: auth.user.avatarUrl || undefined,
      body: parsed.data.body,
      timestamp: new Date().toISOString(),
    };
    draft.matchChats.push(newMsg);
    if (draft.matchChats.length > 400) {
      draft.matchChats.shift();
    }
    broadcastChatMessage(slug, newMsg);
    return newMsg;
  });

  return NextResponse.json({ message: msg }, { status: 201 });
}
