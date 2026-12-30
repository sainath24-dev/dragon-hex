import { EventEmitter } from "events";
import type {
  FeedEvent,
  MatchChatMessage,
  StandingRow,
  VoiceChannel,
  VoiceChannelMessage,
  VoiceServerConfig,
} from "./types";

export interface LiveMatchSummary {
  matchNumber: number;
  map: string;
  status: string;
  winnerTag?: string;
  winnerName?: string;
  winnerKills?: number;
}

export interface LiveTournamentPayload {
  slug: string;
  tournamentId: string;
  title?: string;
  tier?: string;
  format?: string;
  prizePoolInr?: number;
  maps?: string[];
  matchesSummary?: LiveMatchSummary[];
  isLive: boolean;
  status: string;
  activeMatchNumber: number;
  streamUrl: string;
  standings: StandingRow[];
  feed: FeedEvent[];
  booyahBanner?: {
    teamId: string;
    teamName: string;
    teamTag: string;
    matchNumber: number;
    kills: number;
    triggeredAt: string;
  } | null;
  updatedAt: string;
}

const globalForRealtime = globalThis as unknown as {
  __rudraxEmitter?: EventEmitter;
};

const emitter = globalForRealtime.__rudraxEmitter ?? new EventEmitter();
emitter.setMaxListeners(200);
if (!globalForRealtime.__rudraxEmitter) {
  globalForRealtime.__rudraxEmitter = emitter;
}

export function broadcastTournamentUpdate(payload: LiveTournamentPayload) {
  emitter.emit(`tournament:${payload.slug}`, payload);
  emitter.emit("tournaments:any", payload);
}

export function subscribeTournamentUpdates(
  slug: string,
  listener: (payload: LiveTournamentPayload) => void
): () => void {
  const channel = `tournament:${slug}`;
  emitter.on(channel, listener);
  return () => {
    emitter.off(channel, listener);
  };
}

export function broadcastChatMessage(slug: string, message: MatchChatMessage) {
  emitter.emit(`chat:${slug}`, message);
}

export function subscribeChatMessages(
  slug: string,
  listener: (message: MatchChatMessage) => void
): () => void {
  const channel = `chat:${slug}`;
  emitter.on(channel, listener);
  return () => {
    emitter.off(channel, listener);
  };
}

export type VoiceServerEvent =
  | { type: "channels"; channels: VoiceChannel[] }
  | { type: "server"; server: VoiceServerConfig }
  | { type: "message"; channelId: string; message: VoiceChannelMessage }
  | { type: "message_update"; channelId: string; message: VoiceChannelMessage }
  | { type: "message_delete"; channelId: string; messageId: string }
  | { type: "typing"; channelId: string; typers: { userId: string; ign: string }[] }
  | { type: "sync" };

const globalForSlow = globalThis as unknown as {
  __dhxSlowmode?: Map<string, number>;
};
const slowStore = globalForSlow.__dhxSlowmode ?? new Map<string, number>();
if (!globalForSlow.__dhxSlowmode) {
  globalForSlow.__dhxSlowmode = slowStore;
}

export function checkChannelSlowmode(
  channelId: string,
  userId: string,
  slowmodeSec: number
): number {
  if (!slowmodeSec || slowmodeSec <= 0) return 0;
  const key = `${channelId}:${userId}`;
  const now = Date.now();
  const last = slowStore.get(key) ?? 0;
  const waitMs = slowmodeSec * 1000 - (now - last);
  if (waitMs > 0) return Math.ceil(waitMs / 1000);
  slowStore.set(key, now);
  return 0;
}

const globalForTyping = globalThis as unknown as {
  __dhxTyping?: Map<string, Map<string, { ign: string; expiresAt: number }>>;
};
const typingStore =
  globalForTyping.__dhxTyping ??
  new Map<string, Map<string, { ign: string; expiresAt: number }>>();
if (!globalForTyping.__dhxTyping) {
  globalForTyping.__dhxTyping = typingStore;
}

export function setChannelTyping(
  channelId: string,
  userId: string,
  ign: string,
  isTyping = true
): { userId: string; ign: string }[] {
  let chMap = typingStore.get(channelId);
  if (!chMap) {
    chMap = new Map();
    typingStore.set(channelId, chMap);
  }
  const now = Date.now();
  if (isTyping) {
    chMap.set(userId, { ign, expiresAt: now + 5000 });
  } else {
    chMap.delete(userId);
  }
  const active: { userId: string; ign: string }[] = [];
  for (const [uid, info] of chMap.entries()) {
    if (info.expiresAt <= now) {
      chMap.delete(uid);
    } else {
      active.push({ userId: uid, ign: info.ign });
    }
  }
  broadcastVoiceEvent({ type: "typing", channelId, typers: active });
  return active;
}

export function broadcastVoiceEvent(event: VoiceServerEvent) {
  emitter.emit("voice:server", event);
}

export function subscribeVoiceEvents(listener: (event: VoiceServerEvent) => void): () => void {
  emitter.on("voice:server", listener);
  return () => {
    emitter.off("voice:server", listener);
  };
}
