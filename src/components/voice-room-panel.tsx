"use client";

import { useEffect, useRef, useState } from "react";
import { HeadphoneOff, Headphones, Mic, MicOff, PhoneOff, Radio, Volume2 } from "lucide-react";
import { Room, RoomEvent, Track, type Participant, type RemoteTrack } from "livekit-client";
import { apiFetch } from "@/lib/client-api";
import { useAuth } from "./providers";

interface VoiceRoomPanelProps {
  roomSlug: string;
  scope: "squad" | "lobby" | "admin";
  teamId?: string;
  title: string;
  subtitle?: string;
}

interface ParticipantView {
  identity: string;
  name: string;
  isSpeaking: boolean;
  isMuted: boolean;
}

export function VoiceRoomPanel({ roomSlug, scope, teamId, title, subtitle }: VoiceRoomPanelProps) {
  const { user, pushToast } = useAuth();
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [mode, setMode] = useState<"idle" | "livekit" | "preview">("idle");
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [participants, setParticipants] = useState<ParticipantView[]>([]);
  const [statusNote, setStatusNote] = useState("");

  const roomRef = useRef<Room | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const attachedAudioElsRef = useRef<Map<string, HTMLMediaElement>>(new Map());
  const deafenedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  deafenedRef.current = deafened;

  const attachRemoteAudioTrack = (track: RemoteTrack) => {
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
  };

  const detachRemoteAudioTrack = (track: RemoteTrack) => {
    const key = track.sid || track.mediaStreamTrack?.id;
    track.detach().forEach((el) => el.remove());
    if (key) attachedAudioElsRef.current.delete(key);
  };

  const cleanup = async () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    attachedAudioElsRef.current.forEach((el) => {
      el.pause();
      el.srcObject = null;
      el.remove();
    });
    attachedAudioElsRef.current.clear();
    if (audioContainerRef.current) audioContainerRef.current.innerHTML = "";
    if (roomRef.current) {
      const room = roomRef.current;
      roomRef.current = null;
      try {
        room.removeAllListeners();
        await room.disconnect();
      } catch {
        // Ignore disconnect error
      }
    }
    setConnected(false);
    setMode("idle");
    setMicLevel(0);
    setMuted(false);
    setDeafened(false);
    setAudioBlocked(false);
    setParticipants([]);
  };

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, []);

  const syncParticipants = (room: Room) => {
    const all: Participant[] = [room.localParticipant, ...Array.from(room.remoteParticipants.values())];
    setParticipants(
      all.map((p) => ({
        identity: p.identity,
        name: p.name || p.identity,
        isSpeaking: p.isSpeaking,
        isMuted: !p.isMicrophoneEnabled,
      }))
    );
  };

  const joinRoom = async () => {
    if (!user) {
      pushToast({ tone: "error", title: "Sign in required", detail: "Log in to join voice channels." });
      return;
    }
    setConnecting(true);
    setStatusNote("");

    const res = await apiFetch<{
      mode: "livekit" | "preview";
      roomName: string;
      serverUrl?: string;
      token?: string;
      displayName?: string;
      message?: string;
    }>("/api/voice/token", {
      method: "POST",
      body: JSON.stringify({ roomSlug, scope, teamId }),
    });

    if (!res.ok) {
      setConnecting(false);
      pushToast({ tone: "error", title: "Voice access denied", detail: res.data.error });
      return;
    }

    if (res.data.mode === "livekit" && res.data.serverUrl && res.data.token) {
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
      room.on(RoomEvent.ParticipantConnected, () => {
        if (roomRef.current === room) syncParticipants(room);
      });
      room.on(RoomEvent.ParticipantDisconnected, () => {
        if (roomRef.current === room) syncParticipants(room);
      });
      room.on(RoomEvent.ActiveSpeakersChanged, () => {
        if (roomRef.current === room) syncParticipants(room);
      });
      room.on(RoomEvent.TrackMuted, () => {
        if (roomRef.current === room) syncParticipants(room);
      });
      room.on(RoomEvent.TrackUnmuted, () => {
        if (roomRef.current === room) syncParticipants(room);
      });
      room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
        if (roomRef.current === room) setAudioBlocked(!room.canPlaybackAudio);
      });
      room.on(RoomEvent.Disconnected, () => {
        if (roomRef.current !== room) return;
        void cleanup();
      });

      try {
        await room.connect(res.data.serverUrl, res.data.token);
      } catch (err) {
        const detail = err instanceof Error ? err.message : "Could not reach LiveKit Cloud.";
        pushToast({ tone: "error", title: "Connection failed", detail });
        setStatusNote(`LiveKit error: ${detail}`);
        await cleanup();
        setConnecting(false);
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

      let micOk = false;
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        micOk = true;
      } catch (err) {
        setMuted(true);
        const msg = err instanceof Error ? err.message : "Microphone blocked.";
        setStatusNote(`Listening only — mic unavailable (${msg}).`);
      }

      syncParticipants(room);
      setMode("livekit");
      setConnected(true);
      if (micOk) {
        setMuted(false);
        setStatusNote(`LiveKit connected: ${res.data.roomName}`);
      }
      pushToast({ tone: "success", title: "Voice connected", detail: `Joined ${title}` });
      setConnecting(false);
      return;
    }

    // Local preview mode (real microphone level meter using Web Audio API!)
    setMode("preview");
    setConnected(true);
    setStatusNote(res.data.message || "Preview audio monitor active.");
    setParticipants([
      { identity: user.id, name: user.ign, isSpeaking: false, isMuted: false },
      { identity: "sim-1", name: "DHX_REFEREE (Bot Preview)", isSpeaking: false, isMuted: true },
    ]);

    try {
      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const audioCtx = new AudioContext();
        audioCtxRef.current = audioCtx;
        const analyser = audioCtx.createAnalyser();
        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        analyser.fftSize = 256;
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
          const level = Math.min(100, Math.round((avg / 90) * 100));
          setMicLevel(level);
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }
    } catch {
      setStatusNote(
        "Preview active without live mic access. Grant microphone permission to test your input meter."
      );
    }

    setConnecting(false);
  };

  const toggleMute = async () => {
    const next = !muted;
    if (roomRef.current && mode === "livekit") {
      try {
        await roomRef.current.localParticipant.setMicrophoneEnabled(!next);
        syncParticipants(roomRef.current);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Allow microphone permission.";
        pushToast({ tone: "error", title: "Could not enable mic", detail: msg });
        return;
      }
    }
    setMuted(next);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
    }
  };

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
      pushToast({ tone: "error", title: "Audio blocked", detail: "Check browser sound settings." });
    }
  };

  return (
    <div className="border border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d]">
      <div ref={audioContainerRef} className="sr-only" aria-hidden="true" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d1d0d3] bg-[#f2f1f5] px-5 py-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Radio className={`h-4 w-4 ${connected ? "text-[#7759c2] animate-live-dot" : "text-[#fc6d26]"}`} />
            <h3 className="text-[18px] font-[660] text-[#18171d]">{title}</h3>
            <span className="badge-pill font-mono text-[10px] uppercase">{scope}</span>
          </div>
          {subtitle && <p className="mt-1 text-[14px] text-[#74717a]">{subtitle}</p>}
        </div>

        {!connected ? (
          <button
            type="button"
            disabled={connecting}
            onClick={joinRoom}
            className="btn-primary !h-[42px] !text-[14px]"
          >
            {connecting ? "Connecting..." : "Join voice"}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className={`rounded-[4px] border px-3 py-2 text-xs transition ${
                muted
                  ? "border-[#e53c97] bg-[#fcdfd2] text-[#18171d]"
                  : "border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d] hover:bg-[#e8e7eb]"
              }`}
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
            >
              {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleDeafen}
              className={`rounded-[4px] border px-3 py-2 text-xs transition ${
                deafened
                  ? "border-[#fc6d26] bg-[#fcdfd2] text-[#18171d]"
                  : "border-[#d1d0d3] bg-[#fcfbfc] text-[#18171d] hover:bg-[#e8e7eb]"
              }`}
              aria-label={deafened ? "Undeafen audio" : "Deafen audio"}
            >
              {deafened ? <HeadphoneOff className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={cleanup}
              className="rounded-[4px] border border-[#18171d] bg-[#18171d] px-3 py-2 text-xs text-[#fcfbfc]"
              aria-label="Disconnect voice"
            >
              <PhoneOff className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="p-5">
        {connected ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between border border-[#d1d0d3] bg-[#f2f1f5] px-4 py-2.5 text-[12px]">
              <span className="font-mono uppercase text-[#18171d]">
                {mode === "livekit" ? "[ LIVEKIT CONNECTED ]" : "[ LOCAL MIC PREVIEW ]"}
              </span>
              <span className="flex items-center gap-2 font-mono text-[11px] text-[#74717a]">
                <Volume2 className="h-3.5 w-3.5 text-[#7759c2]" />
                {muted ? "MUTED" : "LIVE MIC"}
              </span>
            </div>

            {mode === "preview" && (
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-[11px] uppercase text-[#74717a]">
                  <span>Input Level</span>
                  <span>{muted ? 0 : micLevel}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#e8e7eb]">
                  <div
                    className="h-full bg-[#18171d] transition-all duration-75"
                    style={{ width: `${muted ? 0 : micLevel}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              {participants.map((p) => {
                const active = p.isSpeaking || (p.identity === user?.id && micLevel > 12 && !muted);
                return (
                  <div
                    key={p.identity}
                    className={`flex items-center justify-between border px-3.5 py-2.5 transition ${
                      active ? "border-[#7759c2] bg-[#f2f1f5]" : "border-[#e8e7eb] bg-[#fcfbfc]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-2 w-2 rounded-full ${active ? "bg-[#7759c2]" : "bg-[#d1d0d3]"}`}
                      />
                      <span className="font-mono text-[12px] text-[#18171d]">{p.name}</span>
                    </div>
                    {p.isMuted || (p.identity === user?.id && muted) ? (
                      <MicOff className="h-3.5 w-3.5 text-[#e53c97]" />
                    ) : (
                      <Mic className="h-3.5 w-3.5 text-[#7759c2]" />
                    )}
                  </div>
                );
              })}
            </div>

            {audioBlocked && mode === "livekit" && (
              <button
                type="button"
                onClick={unlockAudio}
                className="inline-flex h-[38px] items-center gap-2 rounded-[4px] bg-[#18171d] px-4 text-[13px] font-[600] text-[#fcfbfc]"
              >
                <Volume2 className="h-4 w-4" /> Enable speaker audio
              </button>
            )}

            {statusNote && <p className="text-[13px] text-[#74717a]">{statusNote}</p>}
          </div>
        ) : (
          <p className="text-[14px] leading-[22px] text-[#74717a]">
            Voice room for your squad, lobby check-in, or staff. Click Join voice to connect.
          </p>
        )}
      </div>
    </div>
  );
}
