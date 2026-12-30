import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { broadcastVoiceEvent } from "@/lib/realtime";
import { generateToken, isAdminRole } from "@/lib/security";
import { mutateDb, readDb } from "@/lib/store";
import { createVoiceChannelSchema } from "@/lib/validation";
import {
  defaultLimitForPreset,
  ensureSystemVoiceChannels,
  ensureVoiceServerConfig,
  getVoiceServerSnapshot,
  hasStaleOrExpiredVoiceState,
  hydrateVoiceChannels,
  hydrateVoiceMessages,
  pruneStaleVoiceParticipants,
} from "@/lib/voice-channels";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(request.url);
  const bootstrapChannelId = searchParams.get("channelId") || "";

  // Read-only fast path — only write to DB when system channels are missing or participants expired
  const db = await readDb();
  const needsWrite =
    !db.voiceChannels ||
    !db.voiceMessages ||
    !db.voiceServer ||
    hasStaleOrExpiredVoiceState(db) ||
    ["sys-find-team-chat", "sys-custom-idp-chat", "sys-find-team-voice", "sys-custom-idp-voice"].some(
      (sysId) => !(db.voiceChannels ?? []).some((c) => c.id === sysId)
    );

  const activeDb = needsWrite
    ? await mutateDb((draft) => {
        ensureSystemVoiceChannels(draft);
        ensureVoiceServerConfig(draft);
        pruneStaleVoiceParticipants(draft);
        return draft;
      })
    : db;

  const server = getVoiceServerSnapshot(activeDb);
  const channels = hydrateVoiceChannels(activeDb);
  const members = (activeDb.users ?? [])
    .filter((u) => !u.banned)
    .slice(0, 120)
    .map((u) => ({
      id: u.id,
      ign: u.ign,
      role: u.role,
      avatarUrl: u.avatarUrl || undefined,
      serverRoleIds: server.memberRoleIds[u.id] ?? [],
    }));

  const messages = bootstrapChannelId
    ? hydrateVoiceMessages(
        activeDb,
        (activeDb.voiceMessages ?? []).filter((m) => m.channelId === bootstrapChannelId).slice(-100)
      )
    : undefined;

  return NextResponse.json({ channels, members, server, messages });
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

    const requestedCategory = (body as { category?: string })?.category;
    const category: "FIND_TEAM" | "CUSTOM_IDP" | "PLAYER_ROOMS" =
      isAdminRole(auth.user.role) &&
      (requestedCategory === "FIND_TEAM" || requestedCategory === "CUSTOM_IDP")
        ? requestedCategory
        : "PLAYER_ROOMS";

    const channel = {
      id: `vch-${generateToken(5)}`,
      slug: `${slugBase}-${generateToken(2)}`,
      name: d.name,
      kind: d.kind,
      category,
      preset: d.preset,
      description:
        d.description ||
        `${d.preset} ${d.kind === "VOICE" ? `voice room (limit ${maxUsers})` : "text room"} by ${auth.user.ign}.`,
      maxUsers,
      locked: false,
      slowmodeSec: 0,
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
