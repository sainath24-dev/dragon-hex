import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { generateToken, isAdminRole } from "@/lib/security";
import { mutateDb } from "@/lib/store";
import { createVoiceChannelSchema } from "@/lib/validation";
import {
  defaultLimitForPreset,
  ensureSystemVoiceChannels,
  hydrateVoiceChannels,
  pruneStaleVoiceParticipants,
} from "@/lib/voice-channels";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const channels = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    pruneStaleVoiceParticipants(db);
    return hydrateVoiceChannels(db);
  });

  return NextResponse.json({ channels });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`voice-ch-create:${getClientIp(request)}`, 15, 5 * 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createVoiceChannelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid channel settings" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const maxUsers =
    d.kind === "TEXT"
      ? 0
      : d.preset === "CUSTOM"
      ? d.maxUsers
      : Math.min(24, Math.max(2, d.maxUsers || defaultLimitForPreset(d.preset)));

  const outcome = await mutateDb((db) => {
    ensureSystemVoiceChannels(db);
    pruneStaleVoiceParticipants(db);

    // Prevent spam: non-admins can hold up to 3 active custom channels
    const ownedCount = db.voiceChannels.filter(
      (c) => !c.isSystem && c.ownerId === auth.user.id
    ).length;
    if (!isAdminRole(auth.user.role) && ownedCount >= 3) {
      return {
        status: 429 as const,
        error: "You already have 3 active channels. Delete one before creating another.",
      };
    }

    const slugBase = d.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 32) || "room";

    const channel = {
      id: `vch-${generateToken(5)}`,
      slug: `${slugBase}-${generateToken(2)}`,
      name: d.name,
      kind: d.kind,
      category: "PLAYER_ROOMS" as const,
      preset: d.preset,
      description:
        d.description ||
        `${d.preset} ${d.kind === "VOICE" ? `voice room (limit ${maxUsers})` : "text room"} by ${auth.user.ign}.`,
      maxUsers,
      isSystem: false,
      ownerId: auth.user.id,
      ownerIgn: auth.user.ign,
      ownerRole: auth.user.role,
      participants: [],
      createdAt: new Date().toISOString(),
    };

    db.voiceChannels.push(channel);
    const hydrated = hydrateVoiceChannels(db);
    broadcastVoiceEvent({ type: "channels", channels: hydrated });
    return { status: 201 as const, channel: hydrated.find((c) => c.id === channel.id) ?? channel, channels: hydrated };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json(
    { channel: outcome.channel, channels: outcome.channels },
    { status: 201 }
  );
}
