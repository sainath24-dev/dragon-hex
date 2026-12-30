import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getLiveKitStatus, mintVoiceToken } from "@/lib/livekit";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { isStaffRole } from "@/lib/security";
import { readDb } from "@/lib/store";
import { voiceTokenRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const rl = checkRateLimit(`voice:${getClientIp(request)}`, 30, 5 * 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = voiceTokenRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid voice room request" }, { status: 400 });
  }

  const { roomSlug, scope, teamId } = parsed.data;
  const db = await readDb();
  const isStaff = isStaffRole(auth.user.role);

  // Strict authorization before issuing any voice token
  if (scope === "admin" && !isStaff) {
    return NextResponse.json(
      { error: "Forbidden: Admin/Caster voice backstage is staff-only." },
      { status: 403 }
    );
  }

  if (scope === "squad") {
    if (!teamId && !isStaff) {
      return NextResponse.json({ error: "Team ID required for squad voice room." }, { status: 400 });
    }
    if (teamId && !isStaff) {
      const team = db.teams.find((t) => t.id === teamId);
      const isMember =
        team &&
        (team.captainUserId === auth.user.id ||
          team.members.some((m) => m.userId === auth.user.id || m.ffUid === auth.user.ffUid));
      if (!isMember) {
        return NextResponse.json({ error: "Forbidden: Not a member of this squad." }, { status: 403 });
      }
    }
  }

  const roomName =
    scope === "admin"
      ? `rdx-admin-${roomSlug}`
      : scope === "squad"
      ? `rdx-squad-${teamId || "staff"}-${roomSlug}`
      : `rdx-lobby-${roomSlug}`;

  const lk = getLiveKitStatus();
  if (!lk.configured) {
    // Graceful local-mode preview metadata when LiveKit Cloud keys aren't configured yet
    return NextResponse.json({
      mode: "preview",
      roomName,
      identity: auth.user.id,
      displayName: auth.user.ign,
      roleBadge: auth.user.role,
      message:
        "LiveKit Cloud credentials not set. Running in local audio-preview mode — add LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in .env.local to connect live multi-player voice.",
    });
  }

  try {
    const minted = await mintVoiceToken({
      roomName,
      identity: auth.user.id,
      displayName: auth.user.ign,
      roleBadge: auth.user.role,
    });
    return NextResponse.json({
      mode: "livekit",
      roomName,
      serverUrl: minted.serverUrl,
      token: minted.token,
      displayName: auth.user.ign,
      roleBadge: auth.user.role,
    });
  } catch {
    return NextResponse.json({ error: "Could not initialize LiveKit voice session." }, { status: 502 });
  }
}
