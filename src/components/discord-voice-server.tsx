"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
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
  Radio,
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
  const chatScrollRef = useRef<HTMLDivElement>(null);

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
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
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
      <div className="bg-[#18171d] px-4 py-24 text-center font-mono text-[13px] text-[#a2a1a6]">
        Loading server...
      </div>
    );
  }

  /* ============================================================
     SIGNED-OUT STATE — Clean GitLab Theme Gate
     ============================================================ */
  if (!user) {
    return (
      <div className="bg-[#fcfbfc] text-[#18171d]">
        <section className="border-b border-[#d1d0d3] py-16">
          <div className="mx-auto max-w-[1170px] px-4 sm:px-6">
            <p className="type-eyebrow text-[#74717a]">[ VOICE &amp; CHAT SERVER ]</p>
            <h1 className="type-h1 mt-3 text-[#18171d]">
              {SITE_CONFIG.shortName} Community Server
            </h1>
            <p className="mt-4 max-w-[620px] text-[18px] leading-[26px] text-[#74717a]">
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
              <div key={item.name} className="border border-[#d1d0d3] bg-[#f2f1f5] p-6">
                <p className="flex items-center justify-between font-mono text-[11px] uppercase text-[#74717a]">
                  <span>{item.tag}</span>
                  <Lock className="h-3.5 w-3.5 text-[#fc6d26]" />
                </p>
                <p className="type-h4 mt-3 text-[#18171d]">{item.name}</p>
                <p className="mt-2 text-[14px] text-[#74717a]">{item.desc}</p>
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
          className={`group flex items-center justify-between gap-1.5 rounded-[4px] border-l-2 px-2.5 py-2 text-[14px] transition-colors ${
            active
              ? "border-[#7225ba] bg-[#3a3a3f] font-[600] text-[#fcfbfc]"
              : isConnectedHere
              ? "border-[#fc6d26] bg-[#2d2b35] text-[#fcfbfc]"
              : "border-transparent text-[#a2a1a6] hover:bg-white/[0.06] hover:text-[#fcfbfc]"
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
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isConnectedHere ? "text-[#fc6d26]" : "text-[#a2a1a6] group-hover:text-[#fcfbfc]"
                }`}
              />
            )}
            <span className="truncate">{ch.name}</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {ch.kind === "VOICE" && (
              <span
                className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  isFull
                    ? "bg-[#e53c97]/20 text-[#e53c97]"
                    : ch.participants.length > 0
                    ? "bg-[#7759c2]/25 text-[#fcfbfc]"
                    : "text-[#a2a1a6]"
                }`}
              >
                {ch.participants.length}/{ch.maxUsers}
              </span>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleDeleteChannel(ch);
                }}
                title="Delete channel"
                className="rounded-[3px] p-0.5 text-[#a2a1a6] opacity-70 transition hover:bg-[#e53c97]/20 hover:text-[#e53c97] hover:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {ch.kind === "VOICE" && ch.participants.length > 0 && (
          <div className="space-y-1 pb-1.5 pl-6 pr-2 pt-0.5">
            {ch.participants.map((p) => {
              const inThisLk = activeVoiceId === ch.id && voiceMode === "livekit";
              const pMuted =
                inThisLk && p.userId in lkParticipantMutes ? lkParticipantMutes[p.userId] : p.muted;
              const pSpeaking = inThisLk
                ? speakingIds.has(p.userId) && !pMuted
                : p.userId === user.id && activeVoiceId === ch.id && !muted && micLevel > 12;
              return (
                <div
                  key={p.userId}
                  className="flex items-center justify-between gap-2 rounded-[3px] px-1.5 py-1 text-[12px] text-[#f7f7f5]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`h-5 w-5 shrink-0 overflow-hidden rounded-[3px] bg-[#3a3a3f] ${
                        pSpeaking ? "ring-2 ring-[#7759c2]" : ""
                      }`}
                    >
                      {p.avatarUrl ? (
                        <img src={p.avatarUrl} alt={p.ign} className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center font-mono text-[9px] text-[#fcfbfc]">
                          {p.ign.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <span className={`truncate ${pSpeaking ? "font-[600] text-[#fcfbfc]" : "text-[#d1d0d3]"}`}>
                      {p.ign}
                    </span>
                  </span>
                  {pSpeaking ? (
                    <span className="flex h-3 items-end gap-[2px]" aria-label="Speaking">
                      <span className="voice-eq-bar h-full w-[2px] bg-[#7759c2]" />
                      <span className="voice-eq-bar h-full w-[2px] bg-[#e53c97]" style={{ animationDelay: "0.18s" }} />
                      <span className="voice-eq-bar h-full w-[2px] bg-[#fc6d26]" style={{ animationDelay: "0.35s" }} />
                    </span>
                  ) : pMuted ? (
                    <MicOff className="h-3 w-3 shrink-0 text-[#e53c97]" />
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
     SIGNED-IN DISCORD-LAYOUT SERVER IN EXACT GITLAB THEME
     ============================================================ */
  return (
    <div className="min-h-[calc(100vh-120px)] bg-[#18171d] text-[#fcfbfc]">
      {/* Hidden container for attached LiveKit remote <audio> tracks */}
      <div ref={audioContainerRef} className="sr-only" aria-hidden="true" />
      {/* Mobile Header */}
      <div className="flex items-center justify-between border-b border-[#45424d] bg-[#24232a] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileRailOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 py-1.5 text-[13px] font-[600]"
        >
          <Menu className="h-4 w-4 text-[#fc6d26]" /> Channels
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
              streamConnected ? "bg-[#7759c2]/25 text-[#fcfbfc]" : "bg-[#3a3a3f] text-[#a2a1a6]"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${streamConnected ? "bg-[#fc6d26] animate-pulse" : "bg-[#74717a]"}`} />
            {streamConnected ? "Live" : "Sync"}
          </span>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1 rounded-[4px] bg-[#fcfbfc] px-3 py-1.5 text-[13px] font-[660] text-[#18171d]"
          >
            <Plus className="h-4 w-4" /> Room
          </button>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1440px] border-x border-[#45424d] lg:h-[calc(100vh-116px)] lg:max-h-[860px] lg:min-h-[600px] lg:grid-cols-[276px_1fr] lg:overflow-hidden">
        {/* Mobile Drawer Backdrop */}
        <AnimatePresence>
          {mobileRailOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[65] bg-[#18171d]/80 backdrop-blur-xs lg:hidden"
              onClick={() => setMobileRailOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* LEFT CHANNEL SIDEBAR */}
        <aside
          className={`flex flex-col justify-between border-r border-[#45424d] bg-[#24232a] lg:min-h-0 lg:overflow-hidden ${
            mobileRailOpen
              ? "fixed inset-y-0 left-0 z-[70] flex w-[284px] max-w-[85vw] shadow-2xl lg:static lg:z-auto lg:w-auto lg:max-w-none lg:shadow-none"
              : "hidden lg:flex"
          }`}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 border-b border-[#45424d]">
              <div
                aria-hidden="true"
                className="h-[3px] w-full"
                style={{
                  backgroundImage: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
                }}
              />
              <div className="flex items-center justify-between px-4 py-3.5">
                <div>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#a2a1a6]">
                    <span className={`h-1.5 w-1.5 rounded-full ${streamConnected ? "bg-[#fc6d26] animate-pulse" : "bg-[#74717a]"}`} />
                    {streamConnected ? "ONLINE SERVER" : "CONNECTING"}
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
                    className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[#fcfbfc] text-[#18171d] transition hover:bg-[#e8e7eb]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileRailOpen(false)}
                    aria-label="Close channels"
                    className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#45424d] text-[#a2a1a6] hover:text-[#fcfbfc] lg:hidden"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3">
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
                    className="w-full rounded-[4px] border border-dashed border-[#45424d] px-3 py-3 text-left text-[12px] text-[#a2a1a6] transition hover:border-[#fcfbfc] hover:text-[#fcfbfc]"
                  >
                    + Create Duo / Trio / Squad room
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM USER & VOICE DOCK */}
          <div className="border-t border-[#45424d] bg-[#1e1d24]">
            {activeVoiceChannel && (
              <div className="flex items-center justify-between border-b border-[#45424d] px-3.5 py-2.5">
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
                <div
                  className={`h-9 w-9 shrink-0 overflow-hidden rounded-[4px] border border-[#45424d] bg-[#3a3a3f] font-mono text-[12px] font-medium text-[#fcfbfc] ${
                    activeVoiceId && !muted && speakingIds.has(user.id) ? "voice-speaking-ring" : ""
                  }`}
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.ign} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      {user.ign.slice(0, 2).toUpperCase()}
                    </div>
                  )}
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
                      muted ? "bg-[#fcdfd2] text-[#18171d]" : "text-[#fcfbfc] hover:bg-[#3a3a3f]"
                    }`}
                    title={muted ? "Unmute" : "Mute"}
                  >
                    {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleDeafen}
                    className={`rounded-[4px] p-1.5 ${
                      deafened ? "bg-[#fcdfd2] text-[#18171d]" : "text-[#fcfbfc] hover:bg-[#3a3a3f]"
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
          <div className="flex min-h-[calc(100vh-160px)] flex-col bg-[#18171d] lg:h-full lg:min-h-0 lg:overflow-hidden">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#45424d] bg-[#212028] px-4 py-3 sm:px-6 sm:py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  {selectedChannel.kind === "TEXT" ? (
                    <Hash className="h-5 w-5 text-[#fc6d26]" />
                  ) : (
                    <Volume2 className="h-5 w-5 text-[#fc6d26]" />
                  )}
                  <h1 className="truncate text-[20px] font-[660] text-[#fcfbfc]">
                    {selectedChannel.name}
                  </h1>
                  <span className="border border-[#45424d] bg-[#18171d] px-2 py-0.5 font-mono text-[10px] uppercase text-[#fcdfd2]">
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
              className={`grid flex-1 lg:min-h-0 lg:overflow-hidden ${
                selectedChannel.kind === "VOICE" ? "xl:grid-cols-12" : "grid-cols-1"
              }`}
            >
              {selectedChannel.kind === "VOICE" && (
                <div className="relative flex flex-col justify-between overflow-hidden border-b border-[#45424d] bg-[#18171d] p-4 sm:p-6 xl:col-span-7 xl:min-h-0 xl:overflow-y-auto xl:border-b-0 xl:border-r">
                  {/* Subtle ambient dot grid matching GitLab design.md */}
                  <div className="pointer-events-none absolute inset-0 hero-dot-grid opacity-30" />
                  <div className="relative z-10">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase text-[#a2a1a6]">
                      <span className="inline-flex items-center gap-2">
                        <Radio className={`h-3.5 w-3.5 ${activeVoiceId === selectedChannel.id ? "text-[#fc6d26] animate-pulse" : "text-[#74717a]"}`} />
                        VOICE MEMBERS · {selectedChannel.participants.length}/
                        {selectedChannel.maxUsers}
                      </span>
                      <span>HOST: {selectedChannel.ownerIgn}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-3.5 md:grid-cols-3">
                      <AnimatePresence initial={false}>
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
                            <motion.div
                              layout
                              key={p.userId}
                              initial={{ opacity: 0, scale: 0.92 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.9 }}
                              transition={{ duration: 0.2 }}
                              className={`relative flex flex-col items-center justify-center border p-5 text-center transition-colors ${
                                speaking
                                  ? "border-[#7759c2] bg-[#2a2738]"
                                  : "border-[#45424d] bg-[#24232a] hover:border-[#fcfbfc]/35"
                              }`}
                            >
                              {isMe && (
                                <span className="absolute right-2 top-2 bg-[#18171d] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#fcdfd2]">
                                  YOU
                                </span>
                              )}

                              <div
                                className={`relative h-16 w-16 overflow-hidden rounded-[6px] border bg-[#3a3a3f] transition ${
                                  speaking ? "voice-speaking-ring border-[#7759c2]" : "border-[#45424d]"
                                }`}
                              >
                                {p.avatarUrl ? (
                                  <img
                                    src={p.avatarUrl}
                                    alt={p.ign}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center font-mono text-[20px] font-medium text-[#fcfbfc]">
                                    {p.ign.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                              </div>

                              <p className="mt-3 flex max-w-full items-center gap-1.5 truncate text-[14px] font-[660] text-[#fcfbfc]">
                                <span className="truncate">{p.ign}</span>
                                {participantMuted && <MicOff className="h-3.5 w-3.5 shrink-0 text-[#e53c97]" />}
                              </p>

                              <div className="mt-1.5 flex h-4 items-center gap-1.5">
                                {speaking ? (
                                  <span className="inline-flex h-3 items-end gap-[2px]">
                                    <span className="voice-eq-bar h-full w-[2.5px] bg-[#7759c2]" />
                                    <span className="voice-eq-bar h-full w-[2.5px] bg-[#e53c97]" style={{ animationDelay: "0.14s" }} />
                                    <span className="voice-eq-bar h-full w-[2.5px] bg-[#fc6d26]" style={{ animationDelay: "0.28s" }} />
                                    <span className="voice-eq-bar h-full w-[2.5px] bg-[#7759c2]" style={{ animationDelay: "0.42s" }} />
                                  </span>
                                ) : (
                                  <span className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                                    {p.role === "SUPER_ADMIN" || p.role === "ADMIN" ? "HOST" : "PLAYER"}
                                  </span>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>

                      {Array.from({
                        length: Math.max(
                          0,
                          Math.min(selectedChannel.maxUsers, 6) - selectedChannel.participants.length
                        ),
                      }).map((_, i) => (
                        <button
                          type="button"
                          key={`empty-${i}`}
                          disabled={voiceConnecting || activeVoiceId === selectedChannel.id}
                          onClick={() => joinVoiceChannel(selectedChannel)}
                          className="flex min-h-[158px] flex-col items-center justify-center gap-1 border border-dashed border-[#45424d] bg-[#18171d]/60 text-[12px] text-[#a2a1a6] transition hover:border-[#7759c2] hover:bg-[#24232a]/60 hover:text-[#fcfbfc] disabled:pointer-events-none disabled:opacity-70"
                        >
                          <Plus className="h-4 w-4 text-[#74717a]" />
                          <span>Open slot</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative z-10 mt-6 space-y-3 border-t border-[#45424d] pt-5">
                    {activeVoiceId === selectedChannel.id && voiceMode === "preview" && (
                      <div className="space-y-1">
                        <div className="flex justify-between font-mono text-[10px] uppercase text-[#a2a1a6]">
                          <span>Mic input level</span>
                          <span>{muted ? 0 : micLevel}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#3a3a3f]">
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
                        className="inline-flex h-[40px] items-center gap-2 rounded-[4px] bg-[#fcdfd2] px-4 text-[13px] font-[660] text-[#18171d]"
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
                              ? "bg-[#fcdfd2] text-[#18171d]"
                              : "border border-[#45424d] bg-[#24232a] text-[#fcfbfc]"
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
                              ? "bg-[#fcdfd2] text-[#18171d]"
                              : "border border-[#45424d] bg-[#24232a] text-[#fcfbfc]"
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
                className={`flex flex-col lg:min-h-0 lg:overflow-hidden ${
                  selectedChannel.kind === "VOICE" ? "xl:col-span-5" : "min-h-[540px] lg:min-h-0"
                }`}
              >
                {selectedChannel.kind === "VOICE" && (
                  <div className="flex shrink-0 items-center gap-2 border-b border-[#45424d] bg-[#212028] px-4 py-2.5 font-mono text-[11px] uppercase text-[#a2a1a6]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#fc6d26]" />
                    Room Chat — paste Room ID / UID
                  </div>
                )}

                <div
                  ref={chatScrollRef}
                  className="max-h-[420px] flex-1 space-y-3 overflow-y-auto p-4 sm:p-5 lg:max-h-none lg:min-h-0"
                >
                  {currentMessages.map((m) => {
                    const isHost =
                      m.senderRole === "ADMIN" ||
                      m.senderRole === "SUPER_ADMIN" ||
                      m.senderRole === "SCORER";
                    const avatarSrc = m.senderAvatarUrl || (m.senderId === user.id ? user.avatarUrl : undefined);
                    return (
                      <div key={m.id} className="group flex items-start gap-3 rounded-[4px] px-2 py-1.5 transition hover:bg-white/[0.03]">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-[4px] border border-[#45424d] bg-[#3a3a3f] font-mono text-[11px] font-medium text-[#fcfbfc]">
                          {avatarSrc ? (
                            <img src={avatarSrc} alt={m.senderIgn} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              {m.senderIgn.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-[660] text-[#fcfbfc]">
                              {m.senderIgn}
                            </span>
                            {isHost && (
                              <span className="bg-[#fcdfd2] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#18171d]">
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
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="flex shrink-0 gap-2 border-t border-[#45424d] bg-[#212028] p-3.5 sm:p-4"
                >
                  <input
                    type="text"
                    maxLength={500}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Message ${selectedChannel.kind === "TEXT" ? "#" : ""}${selectedChannel.name}...`}
                    className="h-[44px] flex-1 rounded-[4px] border border-[#45424d] bg-[#18171d] px-3.5 text-[14px] text-[#fcfbfc] placeholder:text-[#a2a1a6] focus:border-[#7759c2] focus:outline-none"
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
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#18171d]/80 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto border border-[#45424d] bg-[#24232a] text-[#fcfbfc]">
            <div className="flex items-center justify-between border-b border-[#45424d] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase text-[#a2a1a6]">[ NEW CHANNEL ]</p>
                <h2 className="text-[20px] font-[660]">Create your own room</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-[4px] border border-[#45424d] p-1.5 text-[#a2a1a6] hover:text-[#fcfbfc]"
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
                          ? "bg-[#fcfbfc] text-[#18171d]"
                          : "border border-[#45424d] bg-[#18171d] text-[#a2a1a6]"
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
                          ? "bg-[#fcfbfc] text-[#18171d]"
                          : "border border-[#45424d] bg-[#18171d] text-[#a2a1a6]"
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
                  className="h-[44px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3.5 text-[14px] text-[#fcfbfc] focus:border-[#7759c2] focus:outline-none"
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
                  className="h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3.5 text-[13px] text-[#fcfbfc] focus:border-[#7759c2] focus:outline-none"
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
