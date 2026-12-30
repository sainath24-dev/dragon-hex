import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { setChannelTyping } from "@/lib/realtime";

/**
 * Ephemeral in-memory typing indicator — zero database writes so typing stays instant.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  let isTyping = true;
  try {
    const body = (await request.json()) as { typing?: boolean };
    if (typeof body.typing === "boolean") isTyping = body.typing;
  } catch {
    // Default true
  }

  const typers = setChannelTyping(id, auth.user.id, auth.user.ign, isTyping);
  return NextResponse.json({ typers });
}
