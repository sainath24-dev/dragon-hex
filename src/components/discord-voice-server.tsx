"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AtSign,
  Check,
  Hash,
  HeadphoneOff,
  Headphones,
  Lock,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Pencil,
  PhoneOff,
  Plus,
  Reply,
  Send,
  Settings,
  Trash2,
  UserMinus,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import { useAuth } from "./providers";
import {
  EditChannelModal,
  ServerSettingsModal,
  type ServerMemberRow,
} from "./discord-server-admin-modals";
import { apiFetch, readCsrfCookie } from "@/lib/client-api";
import { SITE_CONFIG } from "@/lib/site-config";
import type {
  UserRole,
  VoiceChannel,
  VoiceChannelCategory,
  VoiceChannelMessage,
  VoiceServerConfig,
  VoiceServerRole,
} from "@/lib/types";

type PresetChoice = "DUO" | "TRIO" | "SQUAD" | "CUSTOM";

interface TypingUser {
  userId: string;
  ign: string;
}

const DEFAULT_SERVER_CONFIG: VoiceServerConfig = {
  serverName: `${SITE_CONFIG.shortName} Esports`,
  welcomeNote: "Voice rooms and chat for squads.",
  roles: [],
  memberRoleIds: {},
};

function presetDefaultLimit(p: PresetChoice) {
  if (p === "DUO") return 2;
  if (p === "TRIO") return 3;
  if (p === "SQUAD") return 4;
  return 6;
}

function renderMessageWithMentions(
  body: string,
  myIgn: string | undefined,
  onClickMention: (ign: string) => void
) {
  const parts = body.split(/(@[a-zA-Z0-9._-]+)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("@") && part.length > 1) {
      const target = part.slice(1);
      const isMe = myIgn && target.toLowerCase() === myIgn.toLowerCase();
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onClickMention(target)}
          className={`mx-0.5 inline rounded-[4px] px-1 py-0.5 text-[14px] font-medium transition ${
            isMe
              ? "bg-[#f0b232]/25 text-[#ffd57e] hover:bg-[#f0b232]/40"
              : "bg-[#5865f2]/25 text-[#c9cdfb] hover:bg-[#5865f2] hover:text-white"
          }`}
        >
          {part}
        </button>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function AvatarCircle({
  src,
  ign,
  size = "md",
  ring = false,
  statusDot,
}: {
  src?: string;
  ign: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  ring?: boolean;
  statusDot?: "online" | "muted";
}) {
  const dims =
    size === "xs"
      ? "h-5 w-5 text-[9px]"
      : size === "sm"
      ? "h-7 w-7 text-[11px]"
      : size === "md"
      ? "h-9 w-9 text-[13px]"
      : size === "lg"
      ? "h-10 w-10 text-[14px]"
      : "h-16 w-16 text-[20px]";

  return (
    <div className={`relative shrink-0 ${dims}`}>
      <div
        className={`h-full w-full overflow-hidden rounded-full bg-[#5865f2] transition-shadow ${
          ring ? "ring-[3px] ring-[#23a55a] shadow-[0_0_16px_rgba(35,165,90,0.55)]" : ""
        }`}
      >
        {src ? (
          <img src={src} alt={ign} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-semibold text-white">
            {ign.slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>
      {statusDot && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#232428] ${
            statusDot === "online" ? "bg-[#23a55a]" : "bg-[#f23f43]"
          }`}
        />
      )}
    </div>
  );
}

export function DiscordVoiceServer() {
  const { user, loading, pushToast } = useAuth();

  const [channels, setChannels] = useState<VoiceChannel[]>([]);
  const [members, setMembers] = useState<ServerMemberRow[]>([]);
  const [serverConfig, setServerConfig] = useState<VoiceServerConfig>(DEFAULT_SERVER_CONFIG);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("sys-find-team-chat");
  const [messagesByChannel, setMessagesByChannel] = useState<
    Record<string, VoiceChannelMessage[]>
  >({});
  const [typingByChannel, setTypingByChannel] = useState<Record<string, TypingUser[]>>({});
  const [showMemberList, setShowMemberList] = useState(true);
  const [showVoiceChat, setShowVoiceChat] = useState(false);
  const [unreadVoiceChat, setUnreadVoiceChat] = useState(0);
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [editingChannel, setEditingChannel] = useState<VoiceChannel | null>(null);

  // Composer state
  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<VoiceChannelMessage | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [highlightMsgId, setHighlightMsgId] = useState<string | null>(null);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIdx, setMentionIdx] = useState(0);

  // Layout & modal state
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newKind, setNewKind] = useState<"VOICE" | "TEXT">("VOICE");
  const [newCategory, setNewCategory] = useState<VoiceChannelCategory>("PLAYER_ROOMS");
  const [newPreset, setNewPreset] = useState<PresetChoice>("SQUAD");
  const [newLimit, setNewLimit] = useState(4);
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  // Voice connection state
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const [voiceConnecting, setVoiceConnecting] = useState(false);
  const [voiceMode, setVoiceMode] = useState<"idle" | "livekit" | "preview">("idle");
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [speakingIds, setSpeakingIds] = useState<Set<string>>(() => new Set());
  const [lkParticipantMutes, setLkParticipantMutes] = useState<Record<string, boolean>>({});
  const [micLevel, setMicLevel] = useState(0);
  const [voiceNote, setVoiceNote] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [streamConnected, setStreamConnected] = useState(false);

  const roomRef = useRef<Room | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const attachedAudioElsRef = useRef<Map<string, HTMLMediaElement>>(new Map());
  const deafenedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastMicUpdateRef = useRef(0);
  const lastTypingPingRef = useRef(0);
  const heartbeatRef = useRef<number | null>(null);
  const activeVoiceIdRef = useRef<string | null>(null);
  const selectedIdRef = useRef<string>(selectedId);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLInputElement>(null);
  const msgRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  activeVoiceIdRef.current = activeVoiceId;
  selectedIdRef.current = selectedId;
  deafenedRef.current = deafened;

  const isStaff =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "SCORER";
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const roleMap = useMemo(() => {
    const map = new Map<string, VoiceServerRole>();
    for (const r of serverConfig.roles) map.set(r.id, r);
    return map;
  }, [serverConfig.roles]);

  const getMemberRoles = useCallback(
    (userId: string): VoiceServerRole[] => {
      const ids = serverConfig.memberRoleIds[userId] ?? [];
      return ids
        .map((id) => roleMap.get(id))
        .filter((r): r is VoiceServerRole => Boolean(r))
        .sort((a, b) => b.priority - a.priority);
    },
    [serverConfig.memberRoleIds, roleMap]
  );

  const getMemberColor = useCallback(
    (userId: string, fallbackRole?: UserRole): string => {
      const top = getMemberRoles(userId)[0];
      if (top) return top.color;
      if (fallbackRole === "ADMIN" || fallbackRole === "SUPER_ADMIN") return "#faa81a";
      if (fallbackRole === "SCORER") return "#3498db";
      return "#f2f3f5";
    },
    [getMemberRoles]
  );

  const selectedChannel =
    channels.find((c) => c.id === selectedId) ?? channels[0] ?? null;

  useEffect(() => {
    if (channels.length > 0 && !channels.some((c) => c.id === selectedId)) {
      setSelectedId("sys-find-team-chat");
    }
  }, [channels, selectedId]);

  const activeVoiceChannel = activeVoiceId
    ? channels.find((c) => c.id === activeVoiceId) ?? null
    : null;
  const currentMessages = selectedChannel
    ? messagesByChannel[selectedChannel.id] ?? []
    : [];

  const activeTypers = useMemo(() => {
    if (!selectedChannel || !user) return [];
    return (typingByChannel[selectedChannel.id] ?? []).filter((t) => t.userId !== user.id);
  }, [typingByChannel, selectedChannel, user]);

  // Combine server users + active voice members + message senders for instant @mentions
  const mentionCandidates = useMemo(() => {
    const map = new Map<string, ServerMemberRow>();
    for (const m of members) map.set(m.id, m);
    for (const ch of channels) {
      for (const p of ch.participants) {
        if (!map.has(p.userId)) {
          map.set(p.userId, { id: p.userId, ign: p.ign, role: p.role, avatarUrl: p.avatarUrl });
        }
      }
    }
    for (const msg of currentMessages) {
      if (!map.has(msg.senderId)) {
        map.set(msg.senderId, {
          id: msg.senderId,
          ign: msg.senderIgn,
          role: msg.senderRole,
          avatarUrl: msg.senderAvatarUrl,
        });
      }
    }
    const list = Array.from(map.values()).filter((m) => m.id !== user?.id);
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return list
      .filter((m) => m.ign.toLowerCase().includes(q))
      .slice(0, 6);
  }, [members, channels, currentMessages, user?.id, mentionQuery]);

  const loadMessages = useCallback(async (channelId: string) => {
    const res = await apiFetch<{ messages: VoiceChannelMessage[] }>(
      `/api/voice/channels/${encodeURIComponent(channelId)}/messages`
    );
    if (res.ok && Array.isArray(res.data.messages)) {
      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: res.data.messages,
      }));
    }
  }, []);

  const refreshChannels = useCallback(async (includeMessagesFor?: string) => {
    const qs = includeMessagesFor
      ? `?channelId=${encodeURIComponent(includeMessagesFor)}`
      : "";
    const res = await apiFetch<{
      channels: VoiceChannel[];
      members?: ServerMemberRow[];
      server?: VoiceServerConfig;
      messages?: VoiceChannelMessage[];
    }>(`/api/voice/channels${qs}`);
    if (res.ok && Array.isArray(res.data.channels)) {
      setChannels(res.data.channels);
      if (Array.isArray(res.data.members)) setMembers(res.data.members);
      if (res.data.server) setServerConfig(res.data.server);
      if (includeMessagesFor && Array.isArray(res.data.messages)) {
        setMessagesByChannel((prev) => ({
          ...prev,
          [includeMessagesFor]: res.data.messages!,
        }));
      }
    }
    setBootstrapping(false);
  }, []);

  // Single parallel bootstrap + SSE real-time subscription
  useEffect(() => {
    if (!user) return;
    let alive = true;
    void refreshChannels(selectedIdRef.current);

    const es = new EventSource("/api/voice/stream");
    es.onopen = () => {
      if (alive) setStreamConnected(true);
    };
    es.onerror = () => {
      if (alive) setStreamConnected(false);
    };
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as
          | { type: "channels"; channels: VoiceChannel[] }
          | { type: "server"; server: VoiceServerConfig }
          | { type: "message"; channelId: string; message: VoiceChannelMessage }
          | { type: "message_update"; channelId: string; message: VoiceChannelMessage }
          | { type: "message_delete"; channelId: string; messageId: string }
          | { type: "typing"; channelId: string; typers: TypingUser[] }
          | { type: "sync" };

        if (data.type === "channels" && Array.isArray(data.channels)) {
          setChannels(data.channels);
        } else if (data.type === "server" && data.server) {
          setServerConfig(data.server);
        } else if (data.type === "message" && data.message) {
          setMessagesByChannel((prev) => {
            const existing = prev[data.channelId] ?? [];
            if (existing.some((m) => m.id === data.message.id)) return prev;
            return { ...prev, [data.channelId]: [...existing.slice(-99), data.message] };
          });
          if (data.channelId === selectedIdRef.current && data.message.senderId !== user.id) {
            setUnreadVoiceChat((c) => c + 1);
          }
        } else if (data.type === "message_update" && data.message) {
          setMessagesByChannel((prev) => {
            const existing = prev[data.channelId];
            if (!existing) return prev;
            return {
              ...prev,
              [data.channelId]: existing.map((m) =>
                m.id === data.message.id ? data.message : m
              ),
            };
          });
        } else if (data.type === "message_delete") {
          setMessagesByChannel((prev) => {
            const existing = prev[data.channelId];
            if (!existing) return prev;
            return {
              ...prev,
              [data.channelId]: existing.filter((m) => m.id !== data.messageId),
            };
          });
        } else if (data.type === "typing") {
          setTypingByChannel((prev) => ({ ...prev, [data.channelId]: data.typers }));
        } else if (data.type === "sync" && selectedIdRef.current) {
          void loadMessages(selectedIdRef.current);
        }
      } catch {
        // Ignore malformed frame
      }
    };

    const poll = window.setInterval(() => {
      if (!alive || es.readyState === EventSource.OPEN) return;
      void refreshChannels(selectedIdRef.current);
    }, 6000);

    // Periodically expire stale local typing indicators
    const typingSweep = window.setInterval(() => {
      setTypingByChannel((prev) => {
        if (Object.keys(prev).length === 0) return prev;
        return {};
      });
    }, 7000);

    return () => {
      alive = false;
      window.clearInterval(poll);
      window.clearInterval(typingSweep);
      es.close();
      setStreamConnected(false);
    };
  }, [user, refreshChannels, loadMessages]);

  // Fetch messages when switching channels if not already cached
  useEffect(() => {
    if (user && selectedChannel && !messagesByChannel[selectedChannel.id]) {
      void loadMessages(selectedChannel.id);
    }
    setReplyTo(null);
    setEditingMsgId(null);
    setMentionQuery(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, selectedChannel?.id]);

  // Scoped auto-scroll only inside chat container
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [currentMessages.length, selectedChannel?.id]);

  // Jump & briefly highlight replied-to message
  const scrollToMessage = (id?: string) => {
    if (!id) return;
    const node = msgRefs.current.get(id);
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightMsgId(id);
    window.setTimeout(() => setHighlightMsgId((cur) => (cur === id ? null : cur)), 1600);
  };

  // LiveKit audio helpers
  const attachRemoteAudioTrack = useCallback((track: RemoteTrack) => {
    if (track.kind !== Track.Kind.Audio || !audioContainerRef.current) return;
    const key = track.sid || track.mediaStreamTrack?.id;
    if (key && attachedAudioElsRef.current.has(key)) return;
    const el = track.attach();
    el.autoplay = true;
    el.setAttribute("playsinline", "true");
    el.muted = deafenedRef.current;
    el.volume = 1;
    audioContainerRef.current.appendChild(el);
    if (key) attachedAudioElsRef.current.set(key, el);
    void el.play().catch(() => setAudioBlocked(true));
  }, []);

  const detachRemoteAudioTrack = useCallback((track: RemoteTrack) => {
    const key = track.sid || track.mediaStreamTrack?.id;
    track.detach().forEach((el) => el.remove());
    if (key) attachedAudioElsRef.current.delete(key);
  }, []);

  const clearAttachedAudio = useCallback(() => {
    attachedAudioElsRef.current.forEach((el) => {
      el.pause();
      el.srcObject = null;
      el.remove();
    });
    attachedAudioElsRef.current.clear();
    if (audioContainerRef.current) audioContainerRef.current.innerHTML = "";
  }, []);

  const syncLiveKitRoomState = useCallback((room: Room) => {
    const speakers = new Set<string>();
    const mutes: Record<string, boolean> = {};
    const all = [room.localParticipant, ...Array.from(room.remoteParticipants.values())];
    for (const p of all) {
      if (p.isSpeaking) speakers.add(p.identity);
      mutes[p.identity] = !p.isMicrophoneEnabled;
    }
    setSpeakingIds(speakers);
    setLkParticipantMutes(mutes);
  }, []);

  const teardownAudio = useCallback(
    async (notifyServer = true) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      clearAttachedAudio();
      if (roomRef.current) {
        const room = roomRef.current;
        roomRef.current = null;
        try {
          room.removeAllListeners();
          await room.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }

      const prevId = activeVoiceIdRef.current;
      activeVoiceIdRef.current = null;
      setActiveVoiceId(null);
      setVoiceMode("idle");
      setMicLevel(0);
      setMuted(false);
      setDeafened(false);
      setAudioBlocked(false);
      setSpeakingIds(new Set());
      setLkParticipantMutes({});
      setVoiceNote("");

      if (notifyServer && prevId) {
        await apiFetch(`/api/voice/channels/${encodeURIComponent(prevId)}/leave`, {
          method: "POST",
        });
      }
    },
    [clearAttachedAudio]
  );

  useEffect(() => {
    const handlePageHide = () => {
      const chId = activeVoiceIdRef.current;
      if (!chId) return;
      const csrf = readCsrfCookie();
      void fetch(`/api/voice/channels/${encodeURIComponent(chId)}/leave`, {
        method: "POST",
        keepalive: true,
        credentials: "same-origin",
        headers: csrf ? { "X-CSRF-Token": csrf } : {},
      });
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      void teardownAudio(true);
    };
  }, [teardownAudio]);

  const toggleDeafen = () => {
    const next = !deafenedRef.current;
    deafenedRef.current = next;
    setDeafened(next);
    attachedAudioElsRef.current.forEach((el) => {
      el.muted = next;
    });
  };

  const unlockAudio = async () => {
    try {
      if (roomRef.current) await roomRef.current.startAudio();
      attachedAudioElsRef.current.forEach((el) => {
        el.muted = deafenedRef.current;
        void el.play().catch(() => {});
      });
      setAudioBlocked(false);
    } catch {
      pushToast({ tone: "error", title: "Audio blocked", detail: "Allow sound in your browser." });
    }
  };

  const joinVoiceChannel = async (ch: VoiceChannel) => {
    if (!user || ch.kind !== "VOICE") return;
    if (activeVoiceId === ch.id) {
      setSelectedId(ch.id);
      return;
    }

    setVoiceConnecting(true);
    setVoiceNote("");
    setVoiceError("");
    setAudioBlocked(false);

    if (activeVoiceIdRef.current) await teardownAudio(false);

    const joinRes = await apiFetch<{ channel: VoiceChannel; channels: VoiceChannel[] }>(
      `/api/voice/channels/${encodeURIComponent(ch.id)}/join`,
      { method: "POST", body: JSON.stringify({ action: "join", muted: false }) }
    );

    if (!joinRes.ok) {
      setVoiceConnecting(false);
      setVoiceError(joinRes.data.error || "Could not join channel.");
      pushToast({ tone: "error", title: "Cannot join voice", detail: joinRes.data.error });
      return;
    }

    setChannels(joinRes.data.channels);
    setSelectedId(ch.id);
    setActiveVoiceId(ch.id);
    activeVoiceIdRef.current = ch.id;
    // Minimize chat & member list when joining voice — just like real Discord
    setShowVoiceChat(false);
    setShowMemberList(false);
    setUnreadVoiceChat(0);

    const tokenRes = await apiFetch<{
      mode: "livekit" | "preview";
      roomName: string;
      serverUrl?: string;
      token?: string;
      message?: string;
    }>("/api/voice/token", {
      method: "POST",
      body: JSON.stringify({
        roomSlug: ch.slug.replace(/[^a-z0-9-]/g, "").slice(0, 60) || "main-lobby",
        scope: "lobby",
      }),
    });

    if (!tokenRes.ok) {
      await teardownAudio(true);
      setVoiceError(tokenRes.data.error || "Could not get voice token.");
      setVoiceConnecting(false);
      return;
    }

    if (tokenRes.data.mode === "livekit" && tokenRes.data.serverUrl && tokenRes.data.token) {
      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        audioCaptureDefaults: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      roomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (roomRef.current === room && track.kind === Track.Kind.Audio) {
          attachRemoteAudioTrack(track as RemoteTrack);
        }
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        if (roomRef.current === room && track.kind === Track.Kind.Audio) {
          detachRemoteAudioTrack(track as RemoteTrack);
        }
      });
      room.on(RoomEvent.ActiveSpeakersChanged, () => {
        if (roomRef.current === room) syncLiveKitRoomState(room);
      });
      room.on(RoomEvent.ParticipantConnected, () => {
        if (roomRef.current === room) syncLiveKitRoomState(room);
      });
      room.on(RoomEvent.ParticipantDisconnected, () => {
        if (roomRef.current === room) syncLiveKitRoomState(room);
      });
      room.on(RoomEvent.TrackMuted, () => {
        if (roomRef.current === room) syncLiveKitRoomState(room);
      });
      room.on(RoomEvent.TrackUnmuted, () => {
        if (roomRef.current === room) syncLiveKitRoomState(room);
      });
      room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
        if (roomRef.current === room) setAudioBlocked(!room.canPlaybackAudio);
      });
      room.on(RoomEvent.Reconnecting, () => {
        if (roomRef.current === room) setVoiceNote("Reconnecting...");
      });
      room.on(RoomEvent.Reconnected, () => {
        if (roomRef.current === room) setVoiceNote("Connected");
      });
      room.on(RoomEvent.Disconnected, () => {
        if (roomRef.current === room) void teardownAudio(true);
      });

      try {
        await room.connect(tokenRes.data.serverUrl, tokenRes.data.token);
      } catch (err) {
        const detail = err instanceof Error ? err.message : "Could not reach LiveKit Cloud.";
        await teardownAudio(true);
        setVoiceError(`Could not connect: ${detail}`);
        setVoiceConnecting(false);
        return;
      }

      room.remoteParticipants.forEach((participant) => {
        participant.audioTrackPublications.forEach((pub) => {
          if (pub.track && pub.track.kind === Track.Kind.Audio) {
            attachRemoteAudioTrack(pub.track as RemoteTrack);
          }
        });
      });

      try {
        await room.startAudio();
        setAudioBlocked(!room.canPlaybackAudio);
      } catch {
        setAudioBlocked(true);
      }

      let micReady = false;
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        micReady = true;
      } catch {
        setMuted(true);
        setVoiceNote("Listening only — allow mic permission to talk.");
        void apiFetch(`/api/voice/channels/${encodeURIComponent(ch.id)}/join`, {
          method: "POST",
          body: JSON.stringify({ action: "mute", muted: true }),
        });
      }

      syncLiveKitRoomState(room);
      setVoiceMode("livekit");
      if (micReady) {
        setMuted(false);
        setVoiceNote("Connected");
      }
    } else {
      setVoiceMode("preview");
      setVoiceNote(tokenRes.data.message || "Preview mic monitor");
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const media = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = media;
          const ctx = new AudioContext();
          audioCtxRef.current = ctx;
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          ctx.createMediaStreamSource(media).connect(analyser);
          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const tick = (ts: number) => {
            if (ts - lastMicUpdateRef.current > 80) {
              lastMicUpdateRef.current = ts;
              analyser.getByteFrequencyData(dataArr);
              const avg = dataArr.reduce((a, b) => a + b, 0) / dataArr.length;
              setMicLevel(Math.min(100, Math.round(avg * 1.8)));
            }
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }
      } catch {
        setMuted(true);
        setVoiceNote("Mic blocked — listening only.");
      }
    }

    heartbeatRef.current = window.setInterval(() => {
      if (!activeVoiceIdRef.current) return;
      void apiFetch(`/api/voice/channels/${encodeURIComponent(ch.id)}/join`, {
        method: "POST",
        body: JSON.stringify({ action: "heartbeat" }),
      });
    }, 25_000);

    setVoiceConnecting(false);
    pushToast({ tone: "success", title: `Joined ${ch.name}` });
  };

  const toggleMute = async () => {
    const next = !muted;
    if (roomRef.current && voiceMode === "livekit") {
      try {
        await roomRef.current.localParticipant.setMicrophoneEnabled(!next);
        syncLiveKitRoomState(roomRef.current);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Allow mic permission.";
        pushToast({ tone: "error", title: "Mic error", detail: msg });
        return;
      }
    }
    setMuted(next);
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
    }
    if (activeVoiceId) {
      void apiFetch(`/api/voice/channels/${encodeURIComponent(activeVoiceId)}/join`, {
        method: "POST",
        body: JSON.stringify({ action: "mute", muted: next }),
      });
    }
  };

  // Handle composer input + @mention trigger + throttled typing ping
  const handleComposerChange = (val: string) => {
    setChatInput(val);

    // Detect @mention token before cursor
    const match = val.match(/(?:^|\s)@([a-zA-Z0-9._-]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIdx(0);
    } else {
      setMentionQuery(null);
    }

    // Fire ephemeral typing event at most once every 2.5s
    if (selectedChannel && val.trim().length > 0) {
      const now = Date.now();
      if (now - lastTypingPingRef.current > 2500) {
        lastTypingPingRef.current = now;
        void apiFetch(`/api/voice/channels/${encodeURIComponent(selectedChannel.id)}/typing`, {
          method: "POST",
          body: JSON.stringify({ typing: true }),
        });
      }
    }
  };

  const insertMention = (ign: string) => {
    if (mentionQuery !== null) {
      setChatInput((prev) => prev.replace(/@([a-zA-Z0-9._-]*)$/, `@${ign} `));
    } else {
      setChatInput((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}@${ign} `);
    }
    setMentionQuery(null);
    composerRef.current?.focus();
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChannel || !chatInput.trim()) return;
    const bodyText = chatInput.trim();
    const channelId = selectedChannel.id;
    const replySnapshot = replyTo;

    setSending(true);
    setChatInput("");
    setReplyTo(null);
    setMentionQuery(null);

    const res = await apiFetch<{ message: VoiceChannelMessage }>(
      `/api/voice/channels/${encodeURIComponent(channelId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify({
          body: bodyText,
          ...(replySnapshot
            ? {
                replyToId: replySnapshot.id,
                replyToIgn: replySnapshot.senderIgn,
                replyToSnippet: replySnapshot.body.slice(0, 100),
              }
            : {}),
        }),
      }
    );
    setSending(false);
    if (!res.ok) {
      setChatInput(bodyText);
      if (replySnapshot) setReplyTo(replySnapshot);
      pushToast({ tone: "error", title: "Message failed", detail: res.data.error });
      return;
    }
    if (res.data.message) {
      setMessagesByChannel((prev) => {
        const existing = prev[channelId] ?? [];
        if (existing.some((m) => m.id === res.data.message.id)) return prev;
        return { ...prev, [channelId]: [...existing.slice(-99), res.data.message] };
      });
    }
  };

  const handleSaveEdit = async (msg: VoiceChannelMessage) => {
    const trimmed = editDraft.trim();
    if (!trimmed || trimmed === msg.body) {
      setEditingMsgId(null);
      return;
    }
    const res = await apiFetch<{ message: VoiceChannelMessage }>(
      `/api/voice/channels/${encodeURIComponent(msg.channelId)}/messages/${encodeURIComponent(msg.id)}`,
      { method: "PATCH", body: JSON.stringify({ body: trimmed }) }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Edit failed", detail: res.data.error });
      return;
    }
    setMessagesByChannel((prev) => ({
      ...prev,
      [msg.channelId]: (prev[msg.channelId] ?? []).map((m) =>
        m.id === msg.id ? res.data.message : m
      ),
    }));
    setEditingMsgId(null);
  };

  const handleDeleteMessage = async (msg: VoiceChannelMessage) => {
    const res = await apiFetch(
      `/api/voice/channels/${encodeURIComponent(msg.channelId)}/messages/${encodeURIComponent(msg.id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Delete failed", detail: res.data.error });
      return;
    }
    setMessagesByChannel((prev) => ({
      ...prev,
      [msg.channelId]: (prev[msg.channelId] ?? []).filter((m) => m.id !== msg.id),
    }));
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const res = await apiFetch<{ channel: VoiceChannel; channels: VoiceChannel[] }>(
      "/api/voice/channels",
      {
        method: "POST",
        body: JSON.stringify({
          name: newName.trim(),
          kind: newKind,
          preset: newPreset,
          category: isAdmin ? newCategory : "PLAYER_ROOMS",
          maxUsers: newKind === "TEXT" ? 2 : Number(newLimit),
          description: newDesc.trim(),
        }),
      }
    );
    setCreating(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not create channel", detail: res.data.error });
      return;
    }
    setChannels(res.data.channels);
    setSelectedId(res.data.channel.id);
    setShowCreate(false);
    setNewName("");
    setNewDesc("");
    pushToast({ tone: "success", title: `Created ${res.data.channel.name}` });
  };

  const handleKickFromVoice = async (channelId: string, targetUserId: string, ign: string) => {
    const res = await apiFetch<{ channels: VoiceChannel[] }>(
      `/api/voice/channels/${encodeURIComponent(channelId)}`,
      { method: "PATCH", body: JSON.stringify({ action: "kick", userId: targetUserId }) }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not kick", detail: res.data.error });
      return;
    }
    setChannels(res.data.channels);
    pushToast({ tone: "success", title: `Removed ${ign} from voice` });
  };

  const handleDeleteChannel = async (ch: VoiceChannel) => {
    const res = await apiFetch<{ channels: VoiceChannel[] }>(
      `/api/voice/channels/${encodeURIComponent(ch.id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Delete failed", detail: res.data.error });
      return;
    }
    if (activeVoiceId === ch.id) await teardownAudio(false);
    setChannels(res.data.channels);
    if (selectedId === ch.id) setSelectedId("sys-find-team-chat");
    pushToast({ tone: "success", title: `Deleted ${ch.name}` });
  };

  /* ============================================================
     LOADING / SIGNED-OUT STATE — STRICT DISCORD THEME
     ============================================================ */
  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-68px)] items-center justify-center bg-[#313338] text-[#949ba4]">
        <div className="flex items-center gap-3 text-sm font-medium">
          <span className="h-3 w-3 animate-ping rounded-full bg-[#5865f2]" />
          Connecting to {SITE_CONFIG.shortName} Voice...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[calc(100vh-68px)] bg-[#1e1f22] px-4 py-20 text-[#f2f3f5]">
        <div className="mx-auto max-w-[1040px]">
          <div className="rounded-2xl bg-[#2b2d31] p-8 shadow-2xl sm:p-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#5865f2]/20 px-3 py-1 text-xs font-semibold text-[#c9cdfb]">
              <Volume2 className="h-3.5 w-3.5" /> {SITE_CONFIG.shortName} COMMUNITY SERVER
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Voice rooms &amp; chat for squads.
            </h1>
            <p className="mt-4 max-w-[600px] text-base text-[#b5bac1]">
              Sign in to join Find Team and Custom IDP, make Duo / Trio / Squad voice rooms, reply, @tag, edit, and chat live.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex h-11 items-center rounded-lg bg-[#5865f2] px-6 text-sm font-semibold text-white transition hover:bg-[#4752c4]"
              >
                Sign in to Discord Server
              </Link>
              <Link
                href="/register"
                className="inline-flex h-11 items-center rounded-lg bg-[#23a55a] px-6 text-sm font-semibold text-[#0b120d] transition hover:bg-[#1e904d]"
              >
                Create free account
              </Link>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Hash, name: "find-team", desc: "Post IGN, UID & squad roles." },
              { icon: Hash, name: "custom-idp", desc: "Live Room ID & password feed." },
              { icon: Volume2, name: "Find Team Voice", desc: "Open 24-slot lobby mic room." },
              { icon: Lock, name: "Duo / Trio / Squad", desc: "Auto-deleting player rooms." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.name} className="rounded-xl bg-[#2b2d31] p-5">
                  <Icon className="h-5 w-5 text-[#5865f2]" />
                  <p className="mt-3 text-base font-bold text-white">{item.name}</p>
                  <p className="mt-1 text-sm text-[#949ba4]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const findTeamChannels = channels.filter((c) => c.category === "FIND_TEAM");
  const customIdpChannels = channels.filter((c) => c.category === "CUSTOM_IDP");
  const playerRooms = channels.filter((c) => c.category === "PLAYER_ROOMS");

  const renderChannelRow = (ch: VoiceChannel) => {
    const active = selectedChannel?.id === ch.id;
    const isConnectedHere = activeVoiceId === ch.id;
    const isFull = ch.kind === "VOICE" && ch.maxUsers > 0 && ch.participants.length >= ch.maxUsers;
    const canEdit = isAdmin || (!ch.isSystem && ch.ownerId === user.id);
    const canDelete = !ch.isSystem && (ch.ownerId === user.id || isAdmin);

    return (
      <div key={ch.id} className="space-y-0.5">
        <div
          className={`group flex items-center justify-between gap-1 rounded-[6px] px-2 py-1.5 text-[15px] transition-colors ${
            active
              ? "bg-[#404249] font-medium text-white"
              : isConnectedHere
              ? "bg-[#35373c] text-white"
              : "text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setSelectedId(ch.id);
              setMobileRailOpen(false);
            }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            {ch.locked ? (
              <Lock className="h-[16px] w-[16px] shrink-0 text-[#f0b232]" />
            ) : ch.kind === "TEXT" ? (
              <Hash className="h-[18px] w-[18px] shrink-0 text-[#80848e]" />
            ) : (
              <Volume2
                className={`h-[18px] w-[18px] shrink-0 ${
                  isConnectedHere ? "text-[#23a55a]" : "text-[#80848e]"
                }`}
              />
            )}
            <span className="truncate">{ch.name}</span>
          </button>

          <div className="flex shrink-0 items-center gap-0.5">
            {ch.kind === "VOICE" && (
              <span
                className={`rounded bg-[#1e1f22] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  isFull ? "text-[#f23f43]" : "text-[#b5bac1]"
                }`}
              >
                {ch.participants.length}/{ch.maxUsers}
              </span>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingChannel(ch);
                }}
                title="Edit channel"
                className="rounded p-1 text-[#949ba4] opacity-80 transition hover:bg-[#1e1f22] hover:text-white lg:opacity-0 lg:group-hover:opacity-100"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleDeleteChannel(ch);
                }}
                title="Delete channel"
                className="rounded p-1 text-[#949ba4] opacity-80 transition hover:bg-[#1e1f22] hover:text-[#f23f43] lg:opacity-0 lg:group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {ch.kind === "VOICE" && ch.participants.length > 0 && (
          <div className="space-y-0.5 pb-1 pl-7 pr-2">
            {ch.participants.map((p) => {
              const inThisLk = activeVoiceId === ch.id && voiceMode === "livekit";
              const pMuted =
                inThisLk && p.userId in lkParticipantMutes ? lkParticipantMutes[p.userId] : p.muted;
              const pSpeaking = inThisLk
                ? speakingIds.has(p.userId) && !pMuted
                : p.userId === user.id && activeVoiceId === ch.id && !muted && micLevel > 12;
              const isMe = p.userId === user.id;
              return (
                <div
                  key={p.userId}
                  className={`flex items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-[13px] transition-colors ${
                    pSpeaking ? "bg-[#23a55a]/15" : "hover:bg-[#35373c]/70"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <AvatarCircle src={p.avatarUrl} ign={p.ign} size="xs" ring={pSpeaking} />
                    <span
                      className="truncate font-medium"
                      style={{ color: getMemberColor(p.userId, p.role) }}
                    >
                      {p.ign}
                      {isMe ? " (You)" : ""}
                    </span>
                  </span>
                  {pSpeaking ? (
                    <span className="flex h-3 items-end gap-[2px]">
                      <span className="voice-eq-bar h-full w-[2px] rounded-full bg-[#23a55a]" />
                      <span className="voice-eq-bar h-full w-[2px] rounded-full bg-[#23a55a]" style={{ animationDelay: "0.18s" }} />
                      <span className="voice-eq-bar h-full w-[2px] rounded-full bg-[#23a55a]" style={{ animationDelay: "0.35s" }} />
                    </span>
                  ) : pMuted ? (
                    <MicOff className="h-3.5 w-3.5 shrink-0 text-[#f23f43]" />
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  /* ============================================================
     AUTHENTIC DISCORD DESKTOP / MOBILE UI SHELL
     ============================================================ */
  return (
    <div className="bg-[#1e1f22] text-[#dbdee1]">
      <div ref={audioContainerRef} className="sr-only" aria-hidden="true" />

      {/* Mobile Top Bar */}
      <div className="flex h-12 items-center justify-between border-b border-[#1e1f22] bg-[#2b2d31] px-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileRailOpen(true)}
          className="inline-flex items-center gap-2 rounded-md bg-[#383a40] px-3 py-1.5 text-sm font-medium text-white"
        >
          <Menu className="h-4 w-4" /> Channels
        </button>
        <span className="truncate text-sm font-semibold text-white">
          {selectedChannel ? `${selectedChannel.kind === "TEXT" ? "#" : ""}${selectedChannel.name}` : SITE_CONFIG.shortName}
        </span>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#5865f2] text-white"
          aria-label="Create room"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex lg:h-[calc(100vh-68px)] lg:min-h-[600px] lg:overflow-hidden">
        {/* Far-Left Discord Server Rail */}
        <nav
          aria-label="Server rail"
          className="hidden w-[72px] shrink-0 flex-col items-center gap-2 bg-[#1e1f22] py-3 lg:flex"
        >
          <div className="relative flex w-full items-center justify-center">
            <span className="absolute left-0 h-10 w-1 rounded-r-full bg-white" />
            <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#5865f2] text-sm font-extrabold text-white shadow-lg">
              DHX
            </div>
          </div>
          <div className="mx-auto my-1 h-[2px] w-8 rounded-full bg-[#35373c]" />
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            title="Create Voice or Text Room"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#313338] text-[#23a55a] transition-all hover:rounded-[16px] hover:bg-[#23a55a] hover:text-white"
          >
            <Plus className="h-6 w-6" />
          </button>
          <div className="mt-auto flex flex-col items-center gap-2">
            <span
              title={streamConnected ? "Online" : "Connecting"}
              className={`h-2.5 w-2.5 rounded-full ${
                streamConnected ? "bg-[#23a55a]" : "bg-[#f0b232]"
              }`}
            />
          </div>
        </nav>

        {/* Mobile Drawer Backdrop */}
        <AnimatePresence>
          {mobileRailOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[65] bg-black/70 lg:hidden"
              onClick={() => setMobileRailOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Channel Sidebar (#2b2d31) */}
        <aside
          className={`flex w-[248px] shrink-0 flex-col bg-[#2b2d31] ${
            mobileRailOpen
              ? "fixed inset-y-0 left-0 z-[70] flex shadow-2xl lg:static lg:z-auto lg:shadow-none"
              : "hidden lg:flex"
          }`}
        >
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#1e1f22] px-4 shadow-sm">
            <span className="truncate text-[15px] font-bold text-white">
              {serverConfig.serverName}
            </span>
            <div className="flex items-center gap-1">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileRailOpen(false);
                    setShowServerSettings(true);
                  }}
                  title="Server Settings (Roles & Members)"
                  className="rounded p-1 text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
                >
                  <Settings className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileRailOpen(false);
                  setShowCreate(true);
                }}
                title="Create room"
                className="rounded p-1 text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileRailOpen(false)}
                className="rounded p-1 text-[#b5bac1] hover:text-white lg:hidden"
                aria-label="Close channels"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2 py-3">
            {bootstrapping && channels.length === 0 ? (
              <div className="space-y-2 px-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-8 animate-pulse rounded-md bg-[#35373c]" />
                ))}
              </div>
            ) : (
              <>
                <div>
                  <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wide text-[#949ba4]">
                    Find Team
                  </p>
                  <div className="space-y-0.5">{findTeamChannels.map(renderChannelRow)}</div>
                </div>

                <div>
                  <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wide text-[#949ba4]">
                    Custom IDP
                  </p>
                  <div className="space-y-0.5">{customIdpChannels.map(renderChannelRow)}</div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between px-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#949ba4]">
                      Player Rooms ({playerRooms.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowCreate(true)}
                      className="text-[#949ba4] hover:text-white"
                      title="Create room"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {playerRooms.length > 0 ? (
                    <div className="space-y-0.5">{playerRooms.map(renderChannelRow)}</div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowCreate(true)}
                      className="w-full rounded-md border border-dashed border-[#4e5058] px-3 py-2 text-left text-xs text-[#949ba4] transition hover:border-[#5865f2] hover:text-white"
                    >
                      + Create Duo / Trio / Squad
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Bottom Voice Status + User Dock (#232428) */}
          <div className="shrink-0 bg-[#232428]">
            {activeVoiceChannel && (
              <div className="flex items-center justify-between border-b border-[#1e1f22] px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-[#23a55a]">Voice Connected</p>
                  <p className="truncate text-[11px] text-[#b5bac1]">
                    {activeVoiceChannel.name}
                    {voiceNote ? ` · ${voiceNote}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => teardownAudio(true)}
                  className="rounded-md p-1.5 text-[#dbdee1] hover:bg-[#35373c] hover:text-[#f23f43]"
                  title="Disconnect"
                >
                  <PhoneOff className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex h-[52px] items-center justify-between gap-2 px-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <AvatarCircle
                  src={user.avatarUrl}
                  ign={user.ign}
                  size="md"
                  ring={Boolean(activeVoiceId && !muted && speakingIds.has(user.id))}
                  statusDot={muted ? "muted" : "online"}
                />
                <div className="min-w-0 leading-tight">
                  <p
                    className="truncate text-[13px] font-semibold"
                    style={{ color: getMemberColor(user.id, user.role) }}
                  >
                    {user.ign}
                  </p>
                  <p className="truncate text-[11px] text-[#949ba4]">
                    {activeVoiceChannel ? (muted ? "Muted" : "Voice Active") : `UID ${user.ffUid}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-0.5">
                {activeVoiceId && (
                  <>
                    <button
                      type="button"
                      onClick={toggleMute}
                      className={`rounded p-1.5 transition ${
                        muted ? "text-[#f23f43] hover:bg-[#35373c]" : "text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
                      }`}
                      title={muted ? "Unmute" : "Mute"}
                    >
                      {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleDeafen}
                      className={`rounded p-1.5 transition ${
                        deafened ? "text-[#f23f43] hover:bg-[#35373c]" : "text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
                      }`}
                      title={deafened ? "Undeafen" : "Deafen"}
                    >
                      {deafened ? <HeadphoneOff className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area (#313338) */}
        <section className="flex min-h-[calc(100vh-120px)] min-w-0 flex-1 flex-col bg-[#313338] lg:h-full lg:min-h-0">
          {selectedChannel ? (
            <>
              {/* Channel Header */}
              <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#1e1f22] px-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  {selectedChannel.kind === "TEXT" ? (
                    <Hash className="h-5 w-5 shrink-0 text-[#80848e]" />
                  ) : (
                    <Volume2 className="h-5 w-5 shrink-0 text-[#80848e]" />
                  )}
                  <h1 className="truncate text-[16px] font-bold text-white">
                    {selectedChannel.name}
                  </h1>
                  <span className="hidden h-5 w-px bg-[#3f4147] sm:block" />
                  <p className="hidden truncate text-[13px] text-[#949ba4] sm:block">
                    {selectedChannel.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {selectedChannel.locked && (
                    <span className="hidden items-center gap-1 rounded bg-[#f0b232]/20 px-2 py-1 text-[11px] font-semibold text-[#f0b232] sm:inline-flex">
                      <Lock className="h-3 w-3" /> Locked
                    </span>
                  )}
                  {Boolean(selectedChannel.slowmodeSec) && (
                    <span className="hidden rounded bg-[#2b2d31] px-2 py-1 text-[11px] font-medium text-[#b5bac1] sm:inline-flex">
                      Slow {selectedChannel.slowmodeSec}s
                    </span>
                  )}
                  {selectedChannel.kind === "VOICE" && (
                    <>
                      <span className="hidden items-center gap-1 rounded bg-[#2b2d31] px-2 py-1 text-xs font-medium text-[#b5bac1] sm:inline-flex">
                        <Users className="h-3.5 w-3.5" />
                        {selectedChannel.participants.length}/{selectedChannel.maxUsers}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowVoiceChat((v) => {
                            const next = !v;
                            if (next) setUnreadVoiceChat(0);
                            return next;
                          });
                        }}
                        title={showVoiceChat ? "Hide Chat" : "Show Chat"}
                        className={`relative inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition ${
                          showVoiceChat
                            ? "bg-[#404249] text-white"
                            : "bg-[#2b2d31] text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
                        }`}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{showVoiceChat ? "Hide Chat" : "Chat"}</span>
                        {!showVoiceChat && unreadVoiceChat > 0 && (
                          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#da373c] px-1 text-[10px] font-bold text-white">
                            {unreadVoiceChat > 9 ? "9+" : unreadVoiceChat}
                          </span>
                        )}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowMemberList((v) => !v)}
                    title="Toggle Member List"
                    className={`hidden h-8 w-8 items-center justify-center rounded-md transition xl:inline-flex ${
                      showMemberList ? "bg-[#404249] text-white" : "text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
                    }`}
                  >
                    <Users className="h-4 w-4" />
                  </button>

                  {selectedChannel.kind === "VOICE" &&
                    (activeVoiceId === selectedChannel.id ? (
                      <button
                        type="button"
                        onClick={() => teardownAudio(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#da373c] px-3 text-xs font-semibold text-white transition hover:bg-[#a12829]"
                      >
                        <PhoneOff className="h-3.5 w-3.5" /> Disconnect
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          voiceConnecting ||
                          (selectedChannel.maxUsers > 0 &&
                            selectedChannel.participants.length >= selectedChannel.maxUsers)
                        }
                        onClick={() => joinVoiceChannel(selectedChannel)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#23a55a] px-3 text-xs font-semibold text-[#0b120d] transition hover:bg-[#1e904d] disabled:opacity-45"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        {voiceConnecting
                          ? "Joining..."
                          : selectedChannel.maxUsers > 0 &&
                            selectedChannel.participants.length >= selectedChannel.maxUsers
                          ? "Room Full"
                          : "Join Voice"}
                      </button>
                    ))}
                </div>
              </header>

              {/* Full Discord Voice Stage + Collapsible Side Chat Drawer */}
              <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
                {/* Voice Tiles Stage */}
                {selectedChannel.kind === "VOICE" && (
                  <div className="flex min-w-0 flex-1 flex-col justify-between bg-[#111214] p-4 sm:p-6 xl:min-h-0 xl:overflow-y-auto">
                    <div className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center">
                      <div
                        className={`grid gap-3 sm:gap-4 ${
                          selectedChannel.participants.length <= 1 && !showVoiceChat
                            ? "grid-cols-1 sm:grid-cols-2"
                            : "grid-cols-2 sm:grid-cols-3"
                        }`}
                      >
                        <AnimatePresence initial={false}>
                          {selectedChannel.participants.map((p) => {
                            const isMe = p.userId === user.id;
                            const inThisLk = activeVoiceId === selectedChannel.id && voiceMode === "livekit";
                            const pMuted =
                              inThisLk && p.userId in lkParticipantMutes
                                ? lkParticipantMutes[p.userId]
                                : p.muted;
                            const speaking = inThisLk
                              ? speakingIds.has(p.userId) && !pMuted
                              : isMe && activeVoiceId === selectedChannel.id && !muted && micLevel > 12;

                            return (
                              <motion.div
                                layout
                                key={p.userId}
                                initial={{ opacity: 0, scale: 0.92 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.92 }}
                                className={`relative flex aspect-[16/10] flex-col items-center justify-center rounded-xl bg-[#2b2d31] p-4 transition-shadow ${
                                  speaking
                                    ? "ring-[3px] ring-[#23a55a] shadow-[0_0_26px_rgba(35,165,90,0.32)]"
                                    : "ring-1 ring-white/5"
                                }`}
                              >
                                <AvatarCircle src={p.avatarUrl} ign={p.ign} size="xl" ring={speaking} />
                                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 rounded-md bg-black/65 px-2.5 py-1">
                                  <span
                                    className="flex min-w-0 items-center gap-1.5 truncate text-xs font-semibold"
                                    style={{ color: getMemberColor(p.userId, p.role) }}
                                  >
                                    <span className="truncate">
                                      {p.ign}
                                      {isMe ? " (You)" : ""}
                                    </span>
                                    {speaking && (
                                      <span className="inline-flex h-2.5 items-end gap-[2px] shrink-0">
                                        <span className="voice-eq-bar h-full w-[2px] rounded-full bg-[#23a55a]" />
                                        <span className="voice-eq-bar h-full w-[2px] rounded-full bg-[#23a55a]" style={{ animationDelay: "0.18s" }} />
                                        <span className="voice-eq-bar h-full w-[2px] rounded-full bg-[#23a55a]" style={{ animationDelay: "0.35s" }} />
                                      </span>
                                    )}
                                  </span>
                                  <div className="flex shrink-0 items-center gap-1">
                                    {pMuted && <MicOff className="h-3.5 w-3.5 text-[#f23f43]" />}
                                    {isAdmin && !isMe && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleKickFromVoice(selectedChannel.id, p.userId, p.ign)
                                        }
                                        title={`Remove ${p.ign}`}
                                        className="rounded p-0.5 text-[#ffb4b6] hover:bg-[#da373c] hover:text-white"
                                      >
                                        <UserMinus className="h-3 w-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>

                        {Array.from({
                          length: Math.max(
                            0,
                            Math.min(selectedChannel.maxUsers, showVoiceChat ? 4 : 6) -
                              selectedChannel.participants.length
                          ),
                        }).map((_, i) => (
                          <button
                            key={`open-${i}`}
                            type="button"
                            disabled={voiceConnecting || activeVoiceId === selectedChannel.id}
                            onClick={() => joinVoiceChannel(selectedChannel)}
                            className="flex aspect-[16/10] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#2b2d31] bg-[#1e1f22]/70 text-xs font-medium text-[#949ba4] transition hover:border-[#23a55a] hover:bg-[#2b2d31] hover:text-white disabled:pointer-events-none disabled:opacity-60"
                          >
                            <Plus className="h-5 w-5" />
                            Join Slot
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Floating Discord Bottom Control Dock */}
                    <div className="mx-auto mt-5 w-full max-w-[520px] space-y-2.5">
                      {voiceError && (
                        <div className="rounded-lg bg-[#da373c]/20 px-3 py-2 text-center text-xs text-[#ffb4b6]">
                          {voiceError}
                        </div>
                      )}
                      {audioBlocked && activeVoiceId === selectedChannel.id && (
                        <button
                          type="button"
                          onClick={unlockAudio}
                          className="mx-auto flex h-9 items-center gap-2 rounded-lg bg-[#f0b232] px-4 text-xs font-bold text-[#1e1f22]"
                        >
                          <Volume2 className="h-4 w-4" /> Enable speaker audio
                        </button>
                      )}
                      {activeVoiceId === selectedChannel.id && voiceMode === "preview" && (
                        <div className="rounded-lg bg-[#2b2d31] p-2.5">
                          <div className="mb-1 flex justify-between text-[11px] font-medium text-[#b5bac1]">
                            <span>Mic Level (Preview)</span>
                            <span>{muted ? 0 : micLevel}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1e1f22]">
                            <div
                              className="h-full bg-[#23a55a] transition-all duration-75"
                              style={{ width: `${muted ? 0 : micLevel}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {activeVoiceId === selectedChannel.id && (
                        <div className="flex items-center justify-center gap-3 rounded-2xl bg-[#2b2d31]/95 px-4 py-2.5 shadow-xl">
                          <button
                            type="button"
                            onClick={toggleMute}
                            className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                              muted ? "bg-white text-[#1e1f22]" : "bg-[#3f4147] text-white hover:bg-[#4e5058]"
                            }`}
                            title={muted ? "Unmute" : "Mute"}
                          >
                            {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                          </button>
                          <button
                            type="button"
                            onClick={toggleDeafen}
                            className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                              deafened ? "bg-white text-[#1e1f22]" : "bg-[#3f4147] text-white hover:bg-[#4e5058]"
                            }`}
                            title={deafened ? "Undeafen" : "Deafen"}
                          >
                            {deafened ? <HeadphoneOff className="h-5 w-5" /> : <Headphones className="h-5 w-5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowVoiceChat((v) => {
                                const next = !v;
                                if (next) setUnreadVoiceChat(0);
                                return next;
                              });
                            }}
                            className={`relative flex h-12 w-12 items-center justify-center rounded-full transition ${
                              showVoiceChat
                                ? "bg-[#5865f2] text-white"
                                : "bg-[#3f4147] text-white hover:bg-[#4e5058]"
                            }`}
                            title={showVoiceChat ? "Minimize Chat" : "Open Chat"}
                          >
                            <MessageSquare className="h-5 w-5" />
                            {!showVoiceChat && unreadVoiceChat > 0 && (
                              <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#da373c] px-1 text-[10px] font-bold text-white">
                                {unreadVoiceChat > 9 ? "9+" : unreadVoiceChat}
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => teardownAudio(true)}
                            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#da373c] text-white transition hover:bg-[#a12829]"
                            title="Disconnect"
                          >
                            <PhoneOff className="h-5 w-5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Discord Chat Column — full width on TEXT channels, collapsible 360px drawer on VOICE */}
                {(selectedChannel.kind === "TEXT" || showVoiceChat) && (
                <div
                  className={`flex min-h-0 flex-col bg-[#313338] ${
                    selectedChannel.kind === "VOICE"
                      ? "w-full border-t border-[#1e1f22] xl:w-[360px] xl:shrink-0 xl:border-l xl:border-t-0"
                      : "min-w-0 flex-1"
                  }`}
                >
                  {selectedChannel.kind === "VOICE" && (
                    <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#1e1f22] px-4 text-xs font-bold uppercase tracking-wide text-[#b5bac1]">
                      <span className="inline-flex items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5" /> {selectedChannel.name} Chat
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowVoiceChat(false)}
                        title="Minimize Chat"
                        className="rounded p-1 text-[#949ba4] hover:bg-[#3f4147] hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {/* Messages List */}
                  <div
                    ref={chatScrollRef}
                    className="max-h-[500px] min-h-[260px] flex-1 overflow-y-auto px-4 py-4 lg:max-h-none lg:min-h-0"
                  >
                    <div className="mb-5 border-b border-[#3f4147] pb-4">
                      <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#41434a] text-white">
                        {selectedChannel.kind === "TEXT" ? (
                          <Hash className="h-6 w-6" />
                        ) : (
                          <Volume2 className="h-6 w-6" />
                        )}
                      </div>
                      <h2 className="text-xl font-extrabold text-white">
                        Welcome to {selectedChannel.kind === "TEXT" ? "#" : ""}
                        {selectedChannel.name}!
                      </h2>
                      <p className="mt-1 text-sm text-[#949ba4]">
                        {selectedChannel.description} Type <span className="rounded bg-[#2b2d31] px-1 text-[#c9cdfb]">@</span> to tag a player.
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      {currentMessages.map((m, idx) => {
                        const prev = idx > 0 ? currentMessages[idx - 1] : null;
                        const grouped =
                          Boolean(prev) &&
                          !m.replyToId &&
                          prev!.senderId === m.senderId &&
                          Date.parse(m.timestamp) - Date.parse(prev!.timestamp) < 5 * 60 * 1000;
                        const isMe = m.senderId === user.id;
                        const isHost =
                          m.senderRole === "ADMIN" ||
                          m.senderRole === "SUPER_ADMIN" ||
                          m.senderRole === "SCORER";
                        const mentionsMe = m.body
                          .toLowerCase()
                          .includes(`@${user.ign.toLowerCase()}`);
                        const canEdit = isMe;
                        const canDelete = isMe || isStaff;
                        const avatarSrc =
                          m.senderAvatarUrl || (isMe ? user.avatarUrl : undefined);
                        const isHighlighted = highlightMsgId === m.id;

                        return (
                          <div
                            key={m.id}
                            ref={(el) => {
                              if (el) msgRefs.current.set(m.id, el);
                              else msgRefs.current.delete(m.id);
                            }}
                            className={`group relative rounded px-2 transition-colors ${
                              grouped ? "py-0.5" : "mt-3 pt-1"
                            } ${
                              isHighlighted
                                ? "bg-[#5865f2]/25"
                                : mentionsMe
                                ? "border-l-2 border-[#f0b232] bg-[#f0b232]/10 pl-2"
                                : "hover:bg-[#2e3035]"
                            }`}
                          >
                            {/* Discord Hover Action Toolbar */}
                            <div className="absolute -top-3 right-2 z-10 hidden items-center gap-0.5 rounded-md border border-[#1e1f22] bg-[#2b2d31] p-0.5 shadow-lg group-hover:flex">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyTo(m);
                                  composerRef.current?.focus();
                                }}
                                title="Reply"
                                className="rounded p-1.5 text-[#b5bac1] hover:bg-[#3f4147] hover:text-white"
                              >
                                <Reply className="h-3.5 w-3.5" />
                              </button>
                              {!isMe && (
                                <button
                                  type="button"
                                  onClick={() => insertMention(m.senderIgn)}
                                  title={`Tag @${m.senderIgn}`}
                                  className="rounded p-1.5 text-[#b5bac1] hover:bg-[#3f4147] hover:text-[#c9cdfb]"
                                >
                                  <AtSign className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMsgId(m.id);
                                    setEditDraft(m.body);
                                  }}
                                  title="Edit"
                                  className="rounded p-1.5 text-[#b5bac1] hover:bg-[#3f4147] hover:text-white"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(m)}
                                  title="Delete"
                                  className="rounded p-1.5 text-[#b5bac1] hover:bg-[#da373c] hover:text-white"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            {/* Reply Preview Connector */}
                            {m.replyToId && (
                              <button
                                type="button"
                                onClick={() => scrollToMessage(m.replyToId)}
                                className="mb-0.5 ml-4 flex max-w-full items-center gap-1.5 text-left text-xs text-[#949ba4] hover:text-white"
                              >
                                <span className="h-2.5 w-5 rounded-tl-[6px] border-l-2 border-t-2 border-[#4e5058]" />
                                <span className="font-semibold text-[#c9cdfb]">
                                  @{m.replyToIgn || "player"}
                                </span>
                                <span className="truncate">{m.replyToSnippet || "Original message"}</span>
                              </button>
                            )}

                            <div className="flex items-start gap-3">
                              {grouped ? (
                                <span className="w-10 shrink-0 text-right text-[10px] leading-[22px] text-[#949ba4] opacity-0 group-hover:opacity-100">
                                  {new Date(m.timestamp).toLocaleTimeString("en-IN", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              ) : (
                                <AvatarCircle src={avatarSrc} ign={m.senderIgn} size="lg" />
                              )}

                              <div className="min-w-0 flex-1">
                                {!grouped && (
                                  <div className="flex flex-wrap items-baseline gap-2">
                                    <button
                                      type="button"
                                      onClick={() => !isMe && insertMention(m.senderIgn)}
                                      className="text-[15px] font-semibold hover:underline"
                                      style={{ color: getMemberColor(m.senderId, m.senderRole) }}
                                    >
                                      {m.senderIgn}
                                    </button>
                                    {getMemberRoles(m.senderId)[0] ? (
                                      <span
                                        className="rounded px-1.5 py-[1px] text-[10px] font-bold uppercase text-white"
                                        style={{ backgroundColor: getMemberRoles(m.senderId)[0].color }}
                                      >
                                        {getMemberRoles(m.senderId)[0].name}
                                      </span>
                                    ) : isHost ? (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-[#5865f2] px-1.5 py-[1px] text-[10px] font-bold uppercase text-white">
                                        <Check className="h-2.5 w-2.5" /> STAFF
                                      </span>
                                    ) : null}
                                    <span className="text-[11px] text-[#949ba4]">
                                      {new Date(m.timestamp).toLocaleTimeString("en-IN", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </span>
                                  </div>
                                )}

                                {editingMsgId === m.id ? (
                                  <div className="mt-1 space-y-1.5">
                                    <input
                                      autoFocus
                                      maxLength={500}
                                      value={editDraft}
                                      onChange={(e) => setEditDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          void handleSaveEdit(m);
                                        } else if (e.key === "Escape") {
                                          setEditingMsgId(null);
                                        }
                                      }}
                                      className="w-full rounded-lg bg-[#383a40] px-3 py-2 text-[14px] text-[#dbdee1] outline-none ring-1 ring-[#5865f2]"
                                    />
                                    <p className="text-[11px] text-[#949ba4]">
                                      escape to{" "}
                                      <button
                                        type="button"
                                        onClick={() => setEditingMsgId(null)}
                                        className="text-[#00a8fc] hover:underline"
                                      >
                                        cancel
                                      </button>{" "}
                                      • enter to{" "}
                                      <button
                                        type="button"
                                        onClick={() => void handleSaveEdit(m)}
                                        className="text-[#00a8fc] hover:underline"
                                      >
                                        save
                                      </button>
                                    </p>
                                  </div>
                                ) : (
                                  <p className="break-words text-[15px] leading-[22px] text-[#dbdee1]">
                                    {renderMessageWithMentions(m.body, user.ign, insertMention)}
                                    {m.editedAt && (
                                      <span className="ml-1.5 text-[10px] text-[#949ba4]">
                                        (edited)
                                      </span>
                                    )}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Composer Area (#383a40) */}
                  <div className="relative shrink-0 px-4 pb-3 pt-1">
                    {/* @Mention Autocomplete Popover */}
                    {mentionCandidates.length > 0 && (
                      <div className="absolute bottom-full left-4 right-4 z-20 mb-2 overflow-hidden rounded-lg border border-[#1e1f22] bg-[#2b2d31] p-1.5 shadow-2xl">
                        <p className="px-2 py-1 text-[10px] font-bold uppercase text-[#949ba4]">
                          Members matching @{mentionQuery}
                        </p>
                        {mentionCandidates.map((cand, i) => (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => insertMention(cand.ign)}
                            className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm ${
                              i === mentionIdx
                                ? "bg-[#404249] text-white"
                                : "text-[#dbdee1] hover:bg-[#35373c]"
                            }`}
                          >
                            <AvatarCircle src={cand.avatarUrl} ign={cand.ign} size="xs" />
                            <span className="font-medium">{cand.ign}</span>
                            <span className="ml-auto text-[10px] uppercase text-[#949ba4]">
                              {cand.role}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Active Reply Banner */}
                    {replyTo && (
                      <div className="flex items-center justify-between rounded-t-lg border-b border-[#1e1f22] bg-[#2b2d31] px-3.5 py-2 text-xs text-[#b5bac1]">
                        <span className="truncate">
                          Replying to <strong className="text-white">@{replyTo.senderIgn}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyTo(null)}
                          className="rounded p-0.5 text-[#949ba4] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <form
                      onSubmit={handleSendMessage}
                      className={`flex items-center gap-2 bg-[#383a40] px-3.5 py-2.5 ${
                        replyTo ? "rounded-b-lg" : "rounded-lg"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setChatInput((prev) => `${prev}@`);
                          setMentionQuery("");
                          composerRef.current?.focus();
                        }}
                        title="Tag a player"
                        className="rounded-full p-1 text-[#b5bac1] hover:bg-[#4e5058] hover:text-white"
                      >
                        <AtSign className="h-4 w-4" />
                      </button>
                      <input
                        ref={composerRef}
                        type="text"
                        maxLength={500}
                        disabled={Boolean(selectedChannel.locked && !isStaff)}
                        value={chatInput}
                        onChange={(e) => handleComposerChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (mentionCandidates.length > 0) {
                            if (e.key === "ArrowDown") {
                              e.preventDefault();
                              setMentionIdx((i) => (i + 1) % mentionCandidates.length);
                            } else if (e.key === "ArrowUp") {
                              e.preventDefault();
                              setMentionIdx(
                                (i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length
                              );
                            } else if (e.key === "Tab" || e.key === "Enter") {
                              e.preventDefault();
                              insertMention(mentionCandidates[mentionIdx].ign);
                            } else if (e.key === "Escape") {
                              setMentionQuery(null);
                            }
                          }
                        }}
                        placeholder={
                          selectedChannel.locked && !isStaff
                            ? "This channel is locked by an admin."
                            : `Message ${selectedChannel.kind === "TEXT" ? "#" : ""}${selectedChannel.name}`
                        }
                        className="min-w-0 flex-1 bg-transparent text-[15px] text-[#dbdee1] placeholder:text-[#80848e] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={sending || !chatInput.trim()}
                        className="flex h-8 w-8 items-center justify-center rounded-md bg-[#5865f2] text-white transition hover:bg-[#4752c4] disabled:opacity-35"
                        aria-label="Send message"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>

                    {/* Live Typing Indicator Row */}
                    <div className="mt-1 flex h-4 items-center gap-1.5 px-1 text-[12px] text-[#b5bac1]">
                      {activeTypers.length > 0 && (
                        <>
                          <span className="inline-flex items-center gap-0.5">
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white" style={{ animationDelay: "0.12s" }} />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white" style={{ animationDelay: "0.24s" }} />
                          </span>
                          <span>
                            <strong className="text-white">
                              {activeTypers.map((t) => t.ign).join(", ")}
                            </strong>{" "}
                            {activeTypers.length > 1 ? "are" : "is"} typing...
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-[#949ba4]">
              Select a channel to get started.
            </div>
          )}
        </section>

        {/* Right-Hand Discord Member List Rail */}
        {showMemberList && (
          <aside className="hidden w-[220px] shrink-0 flex-col border-l border-[#1e1f22] bg-[#2b2d31] xl:flex">
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#1e1f22] px-4">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#949ba4]">
                Members — {members.length}
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowServerSettings(true)}
                  className="text-[10px] font-bold uppercase text-[#c9cdfb] hover:underline"
                >
                  Roles
                </button>
              )}
            </div>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2.5">
              {members.map((m) => {
                const topRole = getMemberRoles(m.id)[0];
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => (isAdmin ? setShowServerSettings(true) : insertMention(m.ign))}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition hover:bg-[#35373c]"
                    title={isAdmin ? "Manage roles in Server Settings" : `Tag @${m.ign}`}
                  >
                    <AvatarCircle src={m.avatarUrl} ign={m.ign} size="sm" statusDot="online" />
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-[13px] font-semibold"
                        style={{ color: getMemberColor(m.id, m.role) }}
                      >
                        {m.ign}
                      </p>
                      <p className="truncate text-[10px] text-[#949ba4]">
                        {topRole ? topRole.name : m.role === "SCORER" ? "Lobby Host" : m.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      {/* Admin Server Settings Modal (Overview, Roles, Members) */}
      <AnimatePresence>
        {showServerSettings && isAdmin && (
          <ServerSettingsModal
            server={serverConfig}
            members={members}
            onClose={() => setShowServerSettings(false)}
            onServerUpdated={setServerConfig}
            onMemberSiteRoleUpdated={(userId, nextRole) => {
              setMembers((prev) =>
                prev.map((m) => (m.id === userId ? { ...m, role: nextRole } : m))
              );
            }}
            pushToast={pushToast}
          />
        )}
      </AnimatePresence>

      {/* Admin / Owner Channel Edit Modal */}
      <AnimatePresence>
        {editingChannel && (
          <EditChannelModal
            channel={editingChannel}
            isAdmin={isAdmin}
            onClose={() => setEditingChannel(null)}
            onUpdated={(nextChannels) => setChannels(nextChannels)}
            onCleared={(chId) =>
              setMessagesByChannel((prev) => ({ ...prev, [chId]: [] }))
            }
            pushToast={pushToast}
          />
        )}
      </AnimatePresence>

      {/* Create Room Modal (Discord Style) */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="w-full max-w-md overflow-hidden rounded-xl bg-[#313338] text-[#dbdee1] shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 pt-5">
                <div>
                  <h2 className="text-xl font-bold text-white">Create Channel</h2>
                  <p className="text-xs text-[#949ba4]">in DragonHex Voice Server</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-full p-1.5 text-[#949ba4] hover:bg-[#3f4147] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateChannel} className="space-y-4 p-6">
                <div>
                  <label className="mb-2 block text-[11px] font-bold uppercase text-[#b5bac1]">
                    Channel Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["VOICE", "TEXT"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setNewKind(k)}
                        className={`flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition ${
                          newKind === k
                            ? "bg-[#5865f2] text-white"
                            : "bg-[#2b2d31] text-[#b5bac1] hover:bg-[#3f4147]"
                        }`}
                      >
                        {k === "VOICE" ? <Volume2 className="h-4 w-4" /> : <Hash className="h-4 w-4" />}
                        {k === "VOICE" ? "Voice" : "Text"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[11px] font-bold uppercase text-[#b5bac1]">
                    Squad Size Preset
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(["DUO", "TRIO", "SQUAD", "CUSTOM"] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setNewPreset(p);
                          setNewLimit(presetDefaultLimit(p));
                        }}
                        className={`h-9 rounded-md text-xs font-bold transition ${
                          newPreset === p
                            ? "bg-[#5865f2] text-white"
                            : "bg-[#2b2d31] text-[#b5bac1] hover:bg-[#3f4147]"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {isAdmin && (
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#b5bac1]">
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as VoiceChannelCategory)}
                      className="h-10 w-full rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
                    >
                      <option value="PLAYER_ROOMS">Player Rooms</option>
                      <option value="FIND_TEAM">Find Team</option>
                      <option value="CUSTOM_IDP">Custom IDP</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#b5bac1]">
                    Channel Name
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={36}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. rank-push-squad"
                    className="h-10 w-full rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none ring-1 ring-transparent focus:ring-[#5865f2]"
                  />
                </div>

                {newKind === "VOICE" && (
                  <div>
                    <div className="mb-1.5 flex justify-between text-[11px] font-bold uppercase text-[#b5bac1]">
                      <span>User Limit</span>
                      <span className="text-white">{newLimit} players</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={24}
                      value={newLimit}
                      onChange={(e) => setNewLimit(Number(e.target.value))}
                      className="w-full accent-[#5865f2]"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#b5bac1]">
                    Topic (Optional)
                  </label>
                  <input
                    maxLength={120}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="e.g. Need 1 sniper for evening scrims"
                    className="h-10 w-full rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="h-10 rounded-md px-4 text-sm font-medium text-white hover:underline"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="h-10 rounded-md bg-[#5865f2] px-5 text-sm font-semibold text-white transition hover:bg-[#4752c4] disabled:opacity-50"
                  >
                    {creating ? "Creating..." : "Create Channel"}
                  </button>
                </div>
                {newKind === "VOICE" && !isStaff && (
                  <p className="text-center text-[11px] text-[#949ba4]">
                    Empty player voice rooms auto-delete when everyone leaves.
                  </p>
                )}
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
