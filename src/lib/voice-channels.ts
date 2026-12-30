import type { DatabaseSchema, VoiceChannel, VoiceChannelMessage } from "./types";

const STALE_PARTICIPANT_MS = 90_000;
export const EMPTY_PLAYER_ROOM_GRACE_MS = 120_000; // 2 min grace for brand-new empty room

export const SYSTEM_VOICE_CHANNELS: VoiceChannel[] = [
  {
    id: "sys-find-team-chat",
    slug: "find-team",
    name: "find-team",
    kind: "TEXT",
    category: "FIND_TEAM",
    preset: "COMMUNITY",
    description: "Post your IGN, FF UID, role, and find teammates for scrims & rank push.",
    maxUsers: 0,
    isSystem: true,
    ownerId: "system",
    ownerIgn: "SYSTEM",
    participants: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "sys-custom-idp-chat",
    slug: "custom-idp",
    name: "custom-idp",
    kind: "TEXT",
    category: "CUSTOM_IDP",
    preset: "COMMUNITY",
    description: "Share Custom Room ID & Password updates, BR/CS rules, and lobby slots.",
    maxUsers: 0,
    isSystem: true,
    ownerId: "system",
    ownerIgn: "SYSTEM",
    participants: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "sys-find-team-voice",
    slug: "find-team-voice",
    name: "Find Team Voice",
    kind: "VOICE",
    category: "FIND_TEAM",
    preset: "COMMUNITY",
    description: "Open community voice lobby to meet squads, IGLs, rushers, and snipers.",
    maxUsers: 24,
    isSystem: true,
    ownerId: "system",
    ownerIgn: "SYSTEM",
    participants: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "sys-custom-idp-voice",
    slug: "custom-idp-voice",
    name: "Custom IDP Voice",
    kind: "VOICE",
    category: "CUSTOM_IDP",
    preset: "COMMUNITY",
    description: "Voice room for players joining live Custom ID / Password lobbies.",
    maxUsers: 12,
    isSystem: true,
    ownerId: "system",
    ownerIgn: "SYSTEM",
    participants: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export function ensureSystemVoiceChannels(db: DatabaseSchema): boolean {
  let mutated = false;
  if (!db.voiceChannels) {
    db.voiceChannels = [];
    mutated = true;
  }
  if (!db.voiceMessages) {
    db.voiceMessages = [];
    mutated = true;
  }
  for (const sys of SYSTEM_VOICE_CHANNELS) {
    if (!db.voiceChannels.some((c) => c.id === sys.id)) {
      db.voiceChannels.push({ ...sys, participants: [] });
      mutated = true;
    }
  }
  return mutated;
}

export function isStaffOwnedVoiceChannel(db: DatabaseSchema, ch: VoiceChannel): boolean {
  if (ch.isSystem) return true;
  if (
    ch.ownerRole === "ADMIN" ||
    ch.ownerRole === "SUPER_ADMIN" ||
    ch.ownerRole === "SCORER"
  ) {
    return true;
  }
  const owner = db.users?.find((u) => u.id === ch.ownerId);
  return Boolean(
    owner &&
      (owner.role === "ADMIN" ||
        owner.role === "SUPER_ADMIN" ||
        owner.role === "SCORER")
  );
}

export function deleteChannelIfEmptyPlayerVoice(
  db: DatabaseSchema,
  channelId: string
): boolean {
  const idx = (db.voiceChannels ?? []).findIndex((c) => c.id === channelId);
  if (idx === -1) return false;
  const ch = db.voiceChannels[idx];
  if (ch.kind !== "VOICE" || isStaffOwnedVoiceChannel(db, ch)) return false;
  if (ch.participants.length > 0) return false;

  db.voiceChannels.splice(idx, 1);
  db.voiceMessages = (db.voiceMessages ?? []).filter((m) => m.channelId !== channelId);
  return true;
}

export function hasStaleOrExpiredVoiceState(db: DatabaseSchema): boolean {
  const now = Date.now();
  const cutoff = now - STALE_PARTICIPANT_MS;
  const emptyCutoff = now - EMPTY_PLAYER_ROOM_GRACE_MS;

  for (const ch of db.voiceChannels ?? []) {
    if (ch.participants.some((p) => Date.parse(p.lastSeenAt) < cutoff)) return true;
    if (
      ch.kind === "VOICE" &&
      !isStaffOwnedVoiceChannel(db, ch) &&
      ch.participants.length === 0 &&
      Date.parse(ch.createdAt) < emptyCutoff
    ) {
      return true;
    }
  }
  return false;
}

export function pruneStaleVoiceParticipants(db: DatabaseSchema): boolean {
  const now = Date.now();
  const cutoff = now - STALE_PARTICIPANT_MS;
  const emptyCutoff = now - EMPTY_PLAYER_ROOM_GRACE_MS;
  let mutated = false;
  const toDelete: string[] = [];

  for (const ch of db.voiceChannels ?? []) {
    const before = ch.participants.length;
    ch.participants = ch.participants.filter(
      (p) => Date.parse(p.lastSeenAt) >= cutoff
    );
    const dropped = ch.participants.length !== before;
    if (dropped) mutated = true;

    if (ch.kind === "VOICE" && !isStaffOwnedVoiceChannel(db, ch) && ch.participants.length === 0) {
      if (dropped || Date.parse(ch.createdAt) < emptyCutoff) {
        toDelete.push(ch.id);
      }
    }
  }

  for (const id of toDelete) {
    if (deleteChannelIfEmptyPlayerVoice(db, id)) mutated = true;
  }

  return mutated;
}

export function defaultLimitForPreset(preset: "DUO" | "TRIO" | "SQUAD" | "CUSTOM"): number {
  if (preset === "DUO") return 2;
  if (preset === "TRIO") return 3;
  if (preset === "SQUAD") return 4;
  return 6;
}

/**
 * Dynamically attaches the latest profile avatarUrl & ign from db.users so
 * every player sees up-to-date profile pictures across voice rooms & chat.
 */
export function hydrateVoiceChannels(
  db: DatabaseSchema,
  channels: VoiceChannel[] = db.voiceChannels ?? []
): VoiceChannel[] {
  const userMap = new Map((db.users ?? []).map((u) => [u.id, u]));
  return channels.map((ch) => ({
    ...ch,
    participants: (ch.participants ?? []).map((p) => {
      const u = userMap.get(p.userId);
      return u
        ? { ...p, ign: u.ign || p.ign, avatarUrl: u.avatarUrl || undefined }
        : p;
    }),
  }));
}

export function hydrateVoiceMessages(
  db: DatabaseSchema,
  messages: VoiceChannelMessage[]
): VoiceChannelMessage[] {
  const userMap = new Map((db.users ?? []).map((u) => [u.id, u]));
  return messages.map((m) => {
    const u = userMap.get(m.senderId);
    return u
      ? {
          ...m,
          senderIgn: u.ign || m.senderIgn,
          senderAvatarUrl: u.avatarUrl || undefined,
        }
      : m;
  });
}
