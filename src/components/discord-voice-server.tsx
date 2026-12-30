"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Hash,
  HeadphoneOff,
  Headphones,
  Lock,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Plus,
  Send,
  Trash2,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import { useAuth } from "./providers";
import { apiFetch, readCsrfCookie } from "@/lib/client-api";
import { SITE_CONFIG } from "@/lib/site-config";
import type { VoiceChannel, VoiceChannelMessage } from "@/lib/types";

type PresetChoice = "DUO" | "TRIO" | "SQUAD" | "CUSTOM";

function presetDefaultLimit(p: PresetChoice) {
  if (p === "DUO") return 2;
  if (p === "TRIO") return 3;
  if (p === "SQUAD") return 4;
  return 6;
}

export function DiscordVoiceServer() {
  const { user, loading, pushToast } = useAuth();

  const [channels, setChannels] = useState<VoiceChannel[]>([]);
  const [selectedId, setSelectedId] = useState<string>("sys-find-team-chat");
  const [messagesByChannel, setMessagesByChannel] = useState<
    Record<string, VoiceChannelMessage[]>
  >({});
  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [newName, setNewName] = useState("");
  const [newKind, setNewKind] = useState<"VOICE" | "TEXT">("VOICE");
  const [newPreset, setNewPreset] = useState<PresetChoice>("SQUAD");
  const [newLimit, setNewLimit] = useState(4);
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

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
  const heartbeatRef = useRef<number | null>(null);
  const activeVoiceIdRef = useRef<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  activeVoiceIdRef.current = activeVoiceId;
  deafenedRef.current = deafened;

  const isStaff =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "SCORER";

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

  const loadMessages = useCallback(async (channelId: string) => {
    const res = await apiFetch<{ messages: VoiceChannelMessage[] }>(
      `/api/voice/channels/${encodeURIComponent(channelId)}/messages`
    );
    if (res.ok) {
      setMessagesByChannel((prev) => ({
        ...prev,
        [channelId]: res.data.messages,
      }));
    }
  }, []);

  const refreshChannels = useCallback(async () => {
    const res = await apiFetch<{ channels: VoiceChannel[] }>("/api/voice/channels");
    if (res.ok && Array.isArray(res.data.channels)) {
      setChannels(res.data.channels);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    refreshChannels();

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
          | { type: "message"; channelId: string; message: VoiceChannelMessage };

        if (data.type === "channels" && Array.isArray(data.channels)) {
          setChannels(data.channels);
        } else if (data.type === "message" && data.message) {
          setMessagesByChannel((prev) => {
            const existing = prev[data.channelId] ?? [];
            if (existing.some((m) => m.id === data.message.id)) return prev;
            return {
              ...prev,
              [data.channelId]: [...existing.slice(-99), data.message],
            };
          });
        }
      } catch {
        // Ignore malformed frame
      }
    };

    // Fallback poll so channel presence & chat stay synced on serverless even if SSE drops
    const poll = window.setInterval(() => {
      if (!alive || es.readyState === EventSource.OPEN) return;
      refreshChannels();
    }, 5000);

    return () => {
      alive = false;
      window.clearInterval(poll);
      es.close();
      setStreamConnected(false);
    };
  }, [user, refreshChannels]);

  useEffect(() => {
    if (user && selectedChannel) {
      loadMessages(selectedChannel.id);
    }
  }, [user, selectedChannel?.id, loadMessages]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages.length, selectedChannel?.id]);

  const attachRemoteAudioTrack = useCallback((track: RemoteTrack) => {
    if (track.kind !== Track.Kind.Audio) return;
    const container = audioContainerRef.current;
    if (!container) return;
    const key = track.sid || track.mediaStreamTrack?.id;
    if (key && attachedAudioElsRef.current.has(key)) return;

    const el = track.attach();
    el.autoplay = true;
    el.setAttribute("playsinline", "true");
    el.muted = deafenedRef.current;
    el.volume = 1;
    container.appendChild(el);
    if (key) attachedAudioElsRef.current.set(key, el);
    void el.play().catch(() => {
      setAudioBlocked(true);
    });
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
    if (audioContainerRef.current) {
      audioContainerRef.current.innerHTML = "";
    }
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
      if (roomRef.current) {
        await roomRef.current.startAudio();
      }
      attachedAudioElsRef.current.forEach((el) => {
        el.muted = deafenedRef.current;
        void el.play().catch(() => {});
      });
      setAudioBlocked(false);
    } catch {
      pushToast({
        tone: "error",
        title: "Audio blocked",
        detail: "Tap anywhere on the page and check your browser sound permission.",
      });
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

    if (activeVoiceIdRef.current) {
      await teardownAudio(false);
    }

    const joinRes = await apiFetch<{
      channel: VoiceChannel;
      channels: VoiceChannel[];
    }>(`/api/voice/channels/${encodeURIComponent(ch.id)}/join`, {
      method: "POST",
      body: JSON.stringify({ action: "join", muted: false }),
    });

    if (!joinRes.ok) {
      setVoiceConnecting(false);
      setVoiceError(joinRes.data.error || "Could not join channel.");
      pushToast({
        tone: "error",
        title: "Cannot join voice",
        detail: joinRes.data.error || "Channel is full.",
      });
      return;
    }

    setChannels(joinRes.data.channels);
    setSelectedId(ch.id);
    setActiveVoiceId(ch.id);
    activeVoiceIdRef.current = ch.id;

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
      const errMsg = tokenRes.data.error || "Could not get voice token.";
      setVoiceError(errMsg);
      setVoiceConnecting(false);
      pushToast({ tone: "error", title: "Voice access failed", detail: errMsg });
      return;
    }

    if (
      tokenRes.data.mode === "livekit" &&
      tokenRes.data.serverUrl &&
      tokenRes.data.token
    ) {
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
        if (roomRef.current !== room) return;
        if (track.kind === Track.Kind.Audio) {
          attachRemoteAudioTrack(track as RemoteTrack);
        }
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        if (roomRef.current !== room) return;
        if (track.kind === Track.Kind.Audio) {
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
        if (roomRef.current === room) setVoiceNote("Connected.");
      });
      room.on(RoomEvent.Disconnected, () => {
        if (roomRef.current !== room) return;
        void teardownAudio(true);
      });

      try {
        await room.connect(tokenRes.data.serverUrl, tokenRes.data.token);
      } catch (err) {
        const detail =
          err instanceof Error && err.message
            ? err.message
            : "Could not reach LiveKit Cloud.";
        await teardownAudio(true);
        setVoiceError(`Could not connect: ${detail}`);
        setVoiceConnecting(false);
        pushToast({
          tone: "error",
          title: "Voice connection failed",
          detail,
        });
        return;
      }

      // Attach any remote audio tracks already published before we joined
      room.remoteParticipants.forEach((participant) => {
        participant.audioTrackPublications.forEach((pub) => {
          if (pub.track && pub.track.kind === Track.Kind.Audio) {
            attachRemoteAudioTrack(pub.track as RemoteTrack);
          }
        });
      });

      // Attempt audio playback unlock within the join button user gesture
      try {
        await room.startAudio();
        setAudioBlocked(!room.canPlaybackAudio);
      } catch {
        setAudioBlocked(true);
      }

      // Enable microphone separately so denied mic still lets user listen to teammates!
      let micReady = false;
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        micReady = true;
      } catch (err) {
        const micMsg =
          err instanceof Error && err.message
            ? err.message
            : "Microphone permission blocked.";
        setMuted(true);
        setVoiceNote("Listening only. Allow mic access to talk.");
        apiFetch(`/api/voice/channels/${encodeURIComponent(ch.id)}/join`, {
          method: "POST",
          body: JSON.stringify({ action: "mute", muted: true }),
        });
      }

      syncLiveKitRoomState(room);
      setVoiceMode("livekit");
      if (micReady) {
        setMuted(false);
        setVoiceNote("Connected. You can talk now.");
      }
    } else {
      setVoiceMode("preview");
      setVoiceNote(
        tokenRes.data.message || "Mic test mode. Voice server isn't configured yet."
      );
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const media = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = media;
          const ctx = new AudioContext();
          audioCtxRef.current = ctx;
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          const source = ctx.createMediaStreamSource(media);
          source.connect(analyser);
          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(dataArr);
            const avg = dataArr.reduce((a, b) => a + b, 0) / dataArr.length;
            setMicLevel(Math.min(100, Math.round(avg * 1.8)));
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }
      } catch {
        setMuted(true);
        setVoiceNote("Mic permission denied — connected as listener.");
      }
    }

    heartbeatRef.current = window.setInterval(() => {
      if (!activeVoiceIdRef.current) return;
      apiFetch(`/api/voice/channels/${encodeURIComponent(ch.id)}/join`, {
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
        const msg = err instanceof Error ? err.message : "Allow microphone permission in browser.";
        pushToast({ tone: "error", title: "Could not enable mic", detail: msg });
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
      apiFetch(`/api/voice/channels/${encodeURIComponent(activeVoiceId)}/join`, {
        method: "POST",
        body: JSON.stringify({ action: "mute", muted: next }),
      });
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChannel || !chatInput.trim()) return;
    setSending(true);
    const channelId = selectedChannel.id;
    const res = await apiFetch<{ message: VoiceChannelMessage }>(
      `/api/voice/channels/${encodeURIComponent(channelId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ body: chatInput.trim() }),
      }
    );
    setSending(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Message failed", detail: res.data.error });
      return;
    }
    if (res.data.message) {
      setMessagesByChannel((prev) => {
        const existing = prev[channelId] ?? [];
        if (existing.some((m) => m.id === res.data.message.id)) return prev;
        return {
          ...prev,
          [channelId]: [...existing.slice(-99), res.data.message],
        };
      });
    }
    setChatInput("");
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
    pushToast({
      tone: "success",
      title: `Created ${res.data.channel.name}`,
      detail:
        res.data.channel.kind === "VOICE"
          ? `Limit: ${res.data.channel.maxUsers} players`
          : "Text channel ready",
    });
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
    if (activeVoiceId === ch.id) {
      await teardownAudio(false);
    }
    setChannels(res.data.channels);
    if (selectedId === ch.id) setSelectedId("sys-find-team-chat");
    pushToast({ tone: "success", title: `Deleted ${ch.name}` });
  };

  if (loading) {
    return (
      <div className="bg-[#090a10] px-4 py-24 text-center font-mono text-[13px] text-[#a2a1a6]">
        Loading server...
      </div>
    );
  }

  /* ============================================================
     SIGNED-OUT STATE — Clean GitLab Theme Gate
     ============================================================ */
  if (!user) {
    return (
      <div className="bg-[#0c0d14] text-[#f4f5f8]">
        <section className="border-b border-white/12 py-16">
          <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
            <p className="type-eyebrow text-[#9aa0b4]">[ VOICE &amp; CHAT SERVER ]</p>
            <h1 className="type-h1 mt-3 text-[#f4f5f8]">
              {SITE_CONFIG.shortName} Community Server
            </h1>
            <p className="mt-4 max-w-[620px] text-[18px] leading-[26px] text-[#9aa0b4]">
              Sign in to join voice rooms, chat, and create Duo, Trio, or Squad channels.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="btn-primary">
                Sign in to join server
              </Link>
              <Link href="/register" className="btn-outline">
                Create player account
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1170px] px-4 py-14 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              { tag: "[ TEXT ]", name: "# find-team", desc: "Post your IGN, UID & find squads." },
              { tag: "[ TEXT ]", name: "# custom-idp", desc: "Live Custom Room ID & Password chat." },
              { tag: "[ VOICE · 24 ]", name: "Find Team Voice", desc: "Open lobby mic channel." },
              { tag: "[ CUSTOM ]", name: "Duo / Trio / Squad", desc: "Create your own limited room." },
            ].map((item) => (
              <div key={item.name} className="border border-white/12 bg-[#141622] p-6">
                <p className="flex items-center justify-between font-mono text-[11px] uppercase text-[#9aa0b4]">
                  <span>{item.tag}</span>
                  <Lock className="h-3.5 w-3.5 text-[#ff6a00]" />
                </p>
                <p className="type-h4 mt-3 text-[#f4f5f8]">{item.name}</p>
                <p className="mt-2 text-[14px] text-[#9aa0b4]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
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
    const canDelete = !ch.isSystem && (ch.ownerId === user.id || isStaff);

    return (
      <div key={ch.id} className="space-y-0.5">
        <div
          className={`flex items-center justify-between rounded-[4px] px-2.5 py-2 text-[14px] transition ${
            active
              ? "border-l-2 border-[#00d2ff] bg-[#1a1c29] font-[600] text-[#fcfbfc]"
              : "text-[#a2a1a6] hover:bg-white/[0.06] hover:text-[#fcfbfc]"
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
            {ch.kind === "TEXT" ? (
              <Hash className="h-4 w-4 shrink-0 text-[#a2a1a6]" />
            ) : (
              <Volume2
                className={`h-4 w-4 shrink-0 ${
                  isConnectedHere ? "text-[#ff6a00]" : "text-[#a2a1a6]"
                }`}
              />
            )}
            <span className="truncate">{ch.name}</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {ch.kind === "VOICE" && (
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  isFull ? "text-[#e53c97]" : "text-[#a2a1a6]"
                }`}
              >
                {ch.participants.length}/{ch.maxUsers}
              </span>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => handleDeleteChannel(ch)}
                title="Delete channel"
                className="opacity-65 hover:text-[#e53c97] hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {ch.kind === "VOICE" && ch.participants.length > 0 && (
          <div className="space-y-1 pb-1 pl-7 pr-2">
            {ch.participants.map((p) => (
              <div
                key={p.userId}
                className="flex items-center justify-between text-[12px] text-[#f7f7f5]"
              >
                <span className="flex items-center gap-2 truncate">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7759c2]" />
                  {p.ign}
                </span>
                {p.muted && <MicOff className="h-3 w-3 text-[#e53c97]" />}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  /* ============================================================
     SIGNED-IN DISCORD-LAYOUT SERVER IN EXACT GITLAB THEME
     ============================================================ */
  return (
    <div className="min-h-[calc(100vh-120px)] bg-gradient-to-r from-[#ff2a1f] to-[#ff6a00] text-white">
      {/* Hidden container for attached LiveKit remote <audio> tracks */}
      <div ref={audioContainerRef} className="sr-only" aria-hidden="true" />
      {/* Mobile Header */}
      <div className="flex items-center justify-between border-b border-white/12 bg-[#12131d] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileRailOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-[4px] border border-white/12 px-3 py-1.5 text-[13px] font-[600]"
        >
          <Menu className="h-4 w-4" /> Channels
        </button>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1 rounded-[4px] bg-[#0c0d14] px-3 py-1.5 text-[13px] font-[660] text-[#f4f5f8]"
        >
          <Plus className="h-4 w-4" /> New Room
        </button>
      </div>

      <div className="mx-auto grid min-h-[calc(100vh-120px)] max-w-[1440px] border-x border-white/12 lg:grid-cols-[270px_1fr]">
        {/* Mobile Drawer Backdrop */}
        {mobileRailOpen && (
          <div
            className="fixed inset-0 z-[65] bg-[#090a10]/75 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileRailOpen(false)}
          />
        )}

        {/* LEFT CHANNEL SIDEBAR */}
        <aside
          className={`flex flex-col justify-between border-r border-white/12 bg-[#12131d] ${
            mobileRailOpen
              ? "fixed inset-y-0 left-0 z-[70] flex w-[280px] max-w-[85vw] overflow-y-auto shadow-2xl lg:static lg:z-auto lg:w-auto lg:max-w-none lg:shadow-none"
              : "hidden lg:flex"
          }`}
        >
          <div>
            <div className="border-b border-white/12">
              <div
                aria-hidden="true"
                className="h-[3px] w-full"
                style={{
                  backgroundImage: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
                }}
              />
              <div className="flex items-center justify-between px-4 py-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#a2a1a6]">
                    [ COMMUNITY SERVER ]
                  </p>
                  <p className="text-[16px] font-[660] text-[#fcfbfc]">
                    {SITE_CONFIG.shortName} VOICE
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileRailOpen(false);
                      setShowCreate(true);
                    }}
                    title="Create channel"
                    className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#0c0d14] text-[#f4f5f8] transition hover:bg-[#1b1d2b]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileRailOpen(false)}
                    aria-label="Close channels"
                    className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/12 text-[#a2a1a6] hover:text-[#fcfbfc] lg:hidden"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-3">
              <div>
                <p className="mb-1.5 px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#a2a1a6]">
                  Find Team
                </p>
                <div className="space-y-0.5">{findTeamChannels.map(renderChannelRow)}</div>
              </div>

              <div>
                <p className="mb-1.5 px-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#a2a1a6]">
                  Custom IDP
                </p>
                <div className="space-y-0.5">{customIdpChannels.map(renderChannelRow)}</div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between px-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#a2a1a6]">
                    Player Rooms ({playerRooms.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCreate(true)}
                    className="font-mono text-[10px] uppercase text-[#fcdfd2] hover:underline"
                  >
                    + Create
                  </button>
                </div>
                {playerRooms.length > 0 ? (
                  <div className="space-y-0.5">{playerRooms.map(renderChannelRow)}</div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCreate(true)}
                    className="w-full rounded-[4px] border border-dashed border-white/12 px-3 py-3 text-left text-[12px] text-[#a2a1a6] transition hover:border-[#fcfbfc] hover:text-[#fcfbfc]"
                  >
                    + Create Duo / Trio / Squad room
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM USER & VOICE DOCK */}
          <div className="border-t border-white/12 bg-[#1e1d24]">
            {activeVoiceChannel && (
              <div className="flex items-center justify-between border-b border-white/12 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase text-[#fcdfd2]">
                    ● Voice Connected
                  </p>
                  <p className="truncate text-[13px] font-[600] text-[#fcfbfc]">
                    {activeVoiceChannel.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => teardownAudio(true)}
                  className="rounded-[4px] border border-[#e53c97]/60 p-1.5 text-[#fcfbfc] hover:bg-[#e53c97]/20"
                  title="Disconnect"
                >
                  <PhoneOff className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#1a1c29] font-mono text-[12px] font-medium text-[#fcfbfc]">
                  {user.ign.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-[660] text-[#fcfbfc]">{user.ign}</p>
                  <p className="font-mono text-[10px] text-[#a2a1a6]">UID {user.ffUid}</p>
                </div>
              </div>

              {activeVoiceId && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`rounded-[4px] p-1.5 ${
                      muted ? "bg-[#ff3b1f]/20 text-[#ff8a65]" : "text-[#fcfbfc] hover:bg-[#1a1c29]"
                    }`}
                    title={muted ? "Unmute" : "Mute"}
                  >
                    {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleDeafen}
                    className={`rounded-[4px] p-1.5 ${
                      deafened ? "bg-[#ff3b1f]/20 text-[#ff8a65]" : "text-[#fcfbfc] hover:bg-[#1a1c29]"
                    }`}
                    title={deafened ? "Undeafen" : "Deafen"}
                  >
                    {deafened ? <HeadphoneOff className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* CENTER STAGE + CHANNEL CHAT */}
        {selectedChannel ? (
          <div className="flex min-h-[calc(100vh-120px)] flex-col bg-[#090a10]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 bg-[#212028] px-4 py-3 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  {selectedChannel.kind === "TEXT" ? (
                    <Hash className="h-5 w-5 text-[#ff6a00]" />
                  ) : (
                    <Volume2 className="h-5 w-5 text-[#ff6a00]" />
                  )}
                  <h1 className="truncate text-[20px] font-[660] text-[#fcfbfc]">
                    {selectedChannel.name}
                  </h1>
                  <span className="border border-white/12 bg-[#090a10] px-2 py-0.5 font-mono text-[10px] uppercase text-[#fcdfd2]">
                    {selectedChannel.preset}
                  </span>
                  {selectedChannel.kind === "VOICE" && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#a2a1a6]">
                      <Users className="h-3.5 w-3.5" />
                      {selectedChannel.participants.length}/{selectedChannel.maxUsers}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-[13px] text-[#a2a1a6]">
                  {selectedChannel.description}
                </p>
              </div>

              {selectedChannel.kind === "VOICE" &&
                (activeVoiceId === selectedChannel.id ? (
                  <button
                    type="button"
                    onClick={() => teardownAudio(true)}
                    className="inline-flex h-[40px] items-center gap-2 rounded-[4px] border border-[#e53c97] px-4 text-[13px] font-[600] text-[#fcfbfc] hover:bg-[#e53c97]/20"
                  >
                    <PhoneOff className="h-4 w-4" /> Leave voice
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
                    className="btn-primary-inverse !h-[40px] !text-[13px] disabled:opacity-40"
                  >
                    <Mic className="h-4 w-4" />
                    {voiceConnecting
                      ? "Joining..."
                      : selectedChannel.maxUsers > 0 &&
                        selectedChannel.participants.length >= selectedChannel.maxUsers
                      ? "Channel full"
                      : "Join voice"}
                  </button>
                ))}
            </div>

            <div
              className={`grid flex-1 ${
                selectedChannel.kind === "VOICE" ? "xl:grid-cols-12" : "grid-cols-1"
              }`}
            >
              {selectedChannel.kind === "VOICE" && (
                <div className="flex flex-col justify-between border-b border-white/12 p-4 sm:p-6 xl:col-span-7 xl:border-b-0 xl:border-r">
                  <div>
                    <div className="mb-4 flex items-center justify-between font-mono text-[11px] uppercase text-[#a2a1a6]">
                      <span>
                        [ VOICE MEMBERS · {selectedChannel.participants.length}/
                        {selectedChannel.maxUsers} ]
                      </span>
                      <span>By {selectedChannel.ownerIgn}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3">
                      {selectedChannel.participants.map((p) => {
                        const isMe = p.userId === user.id;
                        const inThisLiveKit = activeVoiceId === selectedChannel.id && voiceMode === "livekit";
                        const participantMuted = inThisLiveKit && p.userId in lkParticipantMutes
                          ? lkParticipantMutes[p.userId]
                          : p.muted;
                        const speaking = inThisLiveKit
                          ? speakingIds.has(p.userId) && !participantMuted
                          : isMe && activeVoiceId === selectedChannel.id && !muted && micLevel > 12;
                        return (
                          <div
                            key={p.userId}
                            className={`flex flex-col items-center justify-center border p-6 text-center transition ${
                              speaking
                                ? "border-[#7759c2] bg-[#1a1c29]"
                                : "border-white/12 bg-[#12131d]"
                            }`}
                          >
                            <div
                              className={`flex h-14 w-14 items-center justify-center font-mono text-[18px] font-medium text-[#fcfbfc] ${
                                speaking ? "border-2 border-[#7759c2] bg-[#090a10]" : "bg-[#1a1c29]"
                              }`}
                            >
                              {p.ign.slice(0, 2).toUpperCase()}
                            </div>
                            <p className="mt-3 flex items-center gap-1.5 text-[14px] font-[660] text-[#fcfbfc]">
                              {p.ign}
                              {participantMuted && <MicOff className="h-3.5 w-3.5 text-[#e53c97]" />}
                            </p>
                            <span className="mt-1 font-mono text-[10px] uppercase text-[#a2a1a6]">
                              {p.role === "SUPER_ADMIN" || p.role === "ADMIN" ? "HOST" : "PLAYER"}
                            </span>
                          </div>
                        );
                      })}

                      {Array.from({
                        length: Math.max(
                          0,
                          Math.min(selectedChannel.maxUsers, 6) - selectedChannel.participants.length
                        ),
                      }).map((_, i) => (
                        <div
                          key={`empty-${i}`}
                          className="flex min-h-[146px] flex-col items-center justify-center border border-dashed border-white/12 bg-[#090a10] text-[12px] text-[#a2a1a6]"
                        >
                          Open slot
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 space-y-3 border-t border-white/12 pt-5">
                    {activeVoiceId === selectedChannel.id && voiceMode === "preview" && (
                      <div className="space-y-1">
                        <div className="flex justify-between font-mono text-[10px] uppercase text-[#a2a1a6]">
                          <span>Mic input level</span>
                          <span>{muted ? 0 : micLevel}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#1a1c29]">
                          <div
                            className="h-full bg-[#7759c2] transition-all duration-75"
                            style={{ width: `${muted ? 0 : micLevel}%` }}
                          />
                        </div>
                      </div>
                    )}
                    {voiceError && (
                      <div className="border border-[#e53c97] bg-[#e53c97]/15 px-3.5 py-2.5 text-[12px] text-[#fcfbfc]">
                        {voiceError}
                      </div>
                    )}
                    {audioBlocked && activeVoiceId === selectedChannel.id && (
                      <button
                        type="button"
                        onClick={unlockAudio}
                        className="inline-flex h-[40px] items-center gap-2 rounded-[4px] bg-[#ff3b1f]/20 px-4 text-[13px] font-[660] text-[#f4f5f8]"
                      >
                        <Volume2 className="h-4 w-4" /> Enable speaker audio
                      </button>
                    )}
                    {voiceNote && activeVoiceId === selectedChannel.id && (
                      <p className="text-[12px] text-[#a2a1a6]">{voiceNote}</p>
                    )}
                    {activeVoiceId === selectedChannel.id && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={toggleMute}
                          className={`inline-flex h-[40px] items-center gap-2 rounded-[4px] px-4 text-[13px] font-[600] ${
                            muted
                              ? "bg-[#ff3b1f]/20 text-[#ff8a65]"
                              : "border border-white/12 bg-[#12131d] text-[#fcfbfc]"
                          }`}
                        >
                          {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                          {muted ? "Unmute" : "Mute"}
                        </button>
                        <button
                          type="button"
                          onClick={toggleDeafen}
                          className={`inline-flex h-[40px] items-center gap-2 rounded-[4px] px-4 text-[13px] font-[600] ${
                            deafened
                              ? "bg-[#ff3b1f]/20 text-[#ff8a65]"
                              : "border border-white/12 bg-[#12131d] text-[#fcfbfc]"
                          }`}
                        >
                          {deafened ? (
                            <HeadphoneOff className="h-4 w-4" />
                          ) : (
                            <Headphones className="h-4 w-4" />
                          )}
                          {deafened ? "Undeafen" : "Deafen"}
                        </button>
                        <button
                          type="button"
                          onClick={() => teardownAudio(true)}
                          className="inline-flex h-[40px] items-center gap-2 rounded-[4px] border border-[#e53c97] px-4 text-[13px] font-[600] text-[#fcfbfc]"
                        >
                          <PhoneOff className="h-4 w-4" /> Disconnect
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div
                className={`flex flex-col ${
                  selectedChannel.kind === "VOICE" ? "xl:col-span-5" : "min-h-[540px]"
                }`}
              >
                {selectedChannel.kind === "VOICE" && (
                  <div className="flex items-center gap-2 border-b border-white/12 bg-[#212028] px-4 py-2.5 font-mono text-[11px] uppercase text-[#a2a1a6]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#ff6a00]" />
                    Room Chat — paste Room ID / UID
                  </div>
                )}

                <div className="max-h-[560px] flex-1 space-y-3 overflow-y-auto p-5">
                  {currentMessages.map((m) => {
                    const isHost =
                      m.senderRole === "ADMIN" ||
                      m.senderRole === "SUPER_ADMIN" ||
                      m.senderRole === "SCORER";
                    return (
                      <div key={m.id} className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#1a1c29] font-mono text-[11px] font-medium text-[#fcfbfc]">
                          {m.senderIgn.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-[660] text-[#fcfbfc]">
                              {m.senderIgn}
                            </span>
                            {isHost && (
                              <span className="bg-[#ff3b1f]/20 px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#f4f5f8]">
                                ADMIN
                              </span>
                            )}
                            <span className="font-mono text-[10px] text-[#a2a1a6]">
                              {new Date(m.timestamp).toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <p className="mt-0.5 break-words text-[14px] leading-[22px] text-[#f7f7f5]">
                            {m.body}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {currentMessages.length === 0 && (
                    <div className="py-12 text-center">
                      <p className="text-[15px] font-[600] text-[#fcfbfc]">
                        Welcome to {selectedChannel.kind === "TEXT" ? "#" : ""}
                        {selectedChannel.name}
                      </p>
                      <p className="mt-1 text-[13px] text-[#a2a1a6]">
                        {selectedChannel.description}
                      </p>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="flex gap-2 border-t border-white/12 bg-[#212028] p-4"
                >
                  <input
                    type="text"
                    maxLength={500}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Message ${selectedChannel.kind === "TEXT" ? "#" : ""}${selectedChannel.name}...`}
                    className="h-[44px] flex-1 rounded-[4px] border border-white/12 bg-[#090a10] px-3.5 text-[14px] text-[#fcfbfc] placeholder:text-[#a2a1a6] focus:border-[#7759c2] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !chatInput.trim()}
                    className="btn-primary-inverse !h-[44px] !px-4 disabled:opacity-40"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center p-12 text-[#a2a1a6]">
            Select a channel from the sidebar.
          </div>
        )}
      </div>

      {/* CREATE CUSTOM CHANNEL MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#090a10]/80 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto border border-white/12 bg-[#12131d] text-[#fcfbfc]">
            <div className="flex items-center justify-between border-b border-white/12 px-6 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase text-[#a2a1a6]">[ NEW CHANNEL ]</p>
                <h2 className="text-[20px] font-[660]">Create your own room</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-[4px] border border-white/12 p-1.5 text-[#a2a1a6] hover:text-[#fcfbfc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateChannel} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase text-[#a2a1a6]">
                  Channel type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["VOICE", "TEXT"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setNewKind(k)}
                      className={`flex h-[42px] items-center justify-center gap-2 rounded-[4px] text-[13px] font-[600] ${
                        newKind === k
                          ? "bg-[#0c0d14] text-[#f4f5f8]"
                          : "border border-white/12 bg-[#090a10] text-[#a2a1a6]"
                      }`}
                    >
                      {k === "VOICE" ? <Volume2 className="h-4 w-4" /> : <Hash className="h-4 w-4" />}
                      {k === "VOICE" ? "Voice + Chat" : "Text Only"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase text-[#a2a1a6]">
                  Squad preset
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
                      className={`h-[38px] rounded-[4px] font-mono text-[11px] font-medium ${
                        newPreset === p
                          ? "bg-[#0c0d14] text-[#f4f5f8]"
                          : "border border-white/12 bg-[#090a10] text-[#a2a1a6]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase text-[#a2a1a6]">
                  Channel name
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={36}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. BR Rank Push Squad"
                  className="h-[44px] w-full rounded-[4px] border border-white/12 bg-[#090a10] px-3.5 text-[14px] text-[#fcfbfc] focus:border-[#7759c2] focus:outline-none"
                />
              </div>

              {newKind === "VOICE" && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] uppercase text-[#a2a1a6]">
                    <span>Player limit</span>
                    <span className="text-[#fcfbfc]">{newLimit} players max</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={24}
                    value={newLimit}
                    onChange={(e) => setNewLimit(Number(e.target.value))}
                    className="w-full accent-[#7759c2]"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block font-mono text-[11px] uppercase text-[#a2a1a6]">
                  Short description (optional)
                </label>
                <input
                  maxLength={120}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="e.g. Need 1 sniper for evening scrims"
                  className="h-[42px] w-full rounded-[4px] border border-white/12 bg-[#090a10] px-3.5 text-[13px] text-[#fcfbfc] focus:border-[#7759c2] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="btn-primary-inverse w-full !h-[44px] !text-[14px]"
              >
                {creating ? "Creating..." : "Create channel"}
              </button>
              {newKind === "VOICE" && !isStaff && (
                <p className="text-center text-[11px] text-[#a2a1a6]">
                  Player voice rooms delete automatically when everyone leaves.
                </p>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
