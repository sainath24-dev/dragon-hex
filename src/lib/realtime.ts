import { EventEmitter } from "events";
import type {
  FeedEvent,
  MatchChatMessage,
  StandingRow,
  VoiceChannel,
  VoiceChannelMessage,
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
  | { type: "message"; channelId: string; message: VoiceChannelMessage };

export function broadcastVoiceEvent(event: VoiceServerEvent) {
  emitter.emit("voice:server", event);
}

export function subscribeVoiceEvents(listener: (event: VoiceServerEvent) => void): () => void {
  emitter.on("voice:server", listener);
  return () => {
    emitter.off("voice:server", listener);
  };
}
