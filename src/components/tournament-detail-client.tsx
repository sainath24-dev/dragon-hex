"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Copy, Lock, MapPin, Mic, Radio, ShieldCheck, Trophy, Users, Video } from "lucide-react";
import { RegisterSquadModal } from "./register-squad-modal";
import { LivePointsTable } from "./live-points-table";
import { MatchHostChat } from "./match-host-chat";
import { useAuth } from "./providers";
import { apiFetch, formatDateTimeIst, formatInr } from "@/lib/client-api";
import type { FeedEvent, PovSubmission, RoomCredentials, StandingRow, Team, TournamentStageGroup } from "@/lib/types";

interface TournamentDetailProps {
  tournament: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    tier: string;
    game: string;
    format: string;
    status: string;
    isLive: boolean;
    activeMatchNumber: number;
    entryFeeInr: number;
    prizePoolInr: number;
    prizeBreakdown: { label: string; amountInr: number }[];
    maxSlots: number;
    registeredCount: number;
    startAt: string;
    coverImage: string;
    maps: string[];
    rules: string[];
    feed: FeedEvent[];
    stages?: TournamentStageGroup[];
    qualifyTopN?: number;
    rushTargetPts?: number;
    booyahBanner?: {
      teamId: string;
      teamName: string;
      teamTag: string;
      matchNumber: number;
      kills: number;
      triggeredAt: string;
    } | null;
  };
  initialTeams: { id: string; name: string; tag: string; logoAccent: string; region: string }[];
  initialStandings: StandingRow[];
}

export function TournamentDetailClient({
  tournament,
  initialTeams,
  initialStandings,
}: TournamentDetailProps) {
  const { user, pushToast } = useAuth();
  const [tab, setTab] = useState<"STANDINGS" | "GROUPS" | "TEAMS" | "POV" | "RULES" | "ROOM">("STANDINGS");
  const [registerOpen, setRegisterOpen] = useState(false);
  const [roomCreds, setRoomCreds] = useState<RoomCredentials | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registeredCount, setRegisteredCount] = useState(tournament.registeredCount);
  const [teams, setTeams] = useState(initialTeams);
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [povList, setPovList] = useState<(Omit<PovSubmission, "videoUrl"> & { videoUrl?: string })[]>([]);
  const [povMatch, setPovMatch] = useState(1);
  const [povUrl, setPovUrl] = useState("");
  const [povNote, setPovNote] = useState("");

  const loadPrivateState = async () => {
    const res = await apiFetch<{
      isRegistered: boolean;
      roomCredentials: RoomCredentials | null;
      registeredTeams: typeof initialTeams;
      tournament: { registeredCount: number };
    }>(`/api/tournaments/${tournament.slug}`);
    if (res.ok) {
      setIsRegistered(res.data.isRegistered);
      setRoomCreds(res.data.roomCredentials);
      setTeams(res.data.registeredTeams);
      setRegisteredCount(res.data.tournament.registeredCount);
    }
    const povRes = await apiFetch<{ submissions: typeof povList }>(`/api/tournaments/${tournament.slug}/pov`);
    if (povRes.ok) setPovList(povRes.data.submissions);
    if (user) {
      const mtRes = await apiFetch<{ teams: Team[] }>("/api/teams?mine=true");
      if (mtRes.ok) setMyTeams(mtRes.data.teams);
    }
  };

  const submitPov = async (e: React.FormEvent) => {
    e.preventDefault();
    const teamId = myTeams[0]?.id || teams[0]?.id;
    if (!teamId) {
      pushToast({ tone: "error", title: "Create a squad first" });
      return;
    }
    const res = await apiFetch(`/api/tournaments/${tournament.slug}/pov`, {
      method: "POST",
      body: JSON.stringify({ matchNumber: povMatch, teamId, videoUrl: povUrl, note: povNote }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "POV submit failed", detail: res.data.error });
      return;
    }
    setPovUrl("");
    setPovNote("");
    pushToast({ tone: "success", title: "POV Submitted for Referee Review" });
    loadPrivateState();
  };

  useEffect(() => {
    loadPrivateState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, tournament.slug]);

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    pushToast({ tone: "success", title: `${label} copied` });
  };

  const slotsFull = registeredCount >= tournament.maxSlots;

  return (
    <div className="bg-[#18171d] pb-20">
      {/* Hero Banner */}
      <div className="relative border-b border-[#45424d] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={tournament.coverImage}
            alt={tournament.title}
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18171d] via-[#18171d]/70 to-[#18171d]/45" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            {tournament.isLive || tournament.status === "LIVE" ? (
              <span className="badge-promo">
                <Radio className="h-3 w-3 text-[#e53c97] animate-live-dot" /> Live Match {tournament.activeMatchNumber}
              </span>
            ) : (
              <span className="border border-[#7759c2] bg-[#3a3a3f] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#fcdfd2]">
                {tournament.status}
              </span>
            )}
            <span className="border border-[#45424d] bg-black/50 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-[#fcfbfc]">
              {tournament.game} · {tournament.format}
            </span>
            <span className="border border-[#45424d] bg-black/50 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-[#fcdfd2]">
              {tournament.tier}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="font-[var(--font-display)] text-3xl font-[660] tracking-[-0.02em] leading-[1.02] text-[#fcfbfc] sm:text-5xl lg:text-6xl">
                {tournament.title}
              </h1>
              <p className="mt-3 text-sm text-[#f7f7f5] sm:text-base">{tournament.subtitle}</p>
              <div className="mt-5 flex flex-wrap gap-5 font-mono text-xs text-[#f7f7f5]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#fc6d26]" />
                  {formatDateTimeIst(tournament.startAt)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#fcdfd2]" />
                  {registeredCount} / {tournament.maxSlots} Squads
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#a2a1a6]" />
                  {tournament.maps.join(" · ")}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/live/${tournament.slug}`}
                className="inline-flex items-center gap-2 border border-[#5d5967] bg-white/[0.05] px-5 py-3 font-mono text-xs uppercase tracking-wider text-[#fcfbfc] transition hover:border-[#fcfbfc] hover:text-[#fcdfd2]"
              >
                <Radio className="h-4 w-4" />
                Live Broadcast
              </Link>
              {tournament.status === "OPEN" && !isRegistered && (
                <button
                  type="button"
                  disabled={slotsFull}
                  onClick={() => setRegisterOpen(true)}
                  className="btn-primary-inverse disabled:opacity-50"
                >
                  {slotsFull ? "Lobby Full" : "Register Squad"}
                </button>
              )}
              {isRegistered && (
                <span className="inline-flex items-center gap-2 border border-[#7759c2] bg-[#3a3a3f] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-[#fcdfd2]">
                  <CheckCircle2 className="h-4 w-4" />
                  Squad Registered
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mb-6 flex flex-nowrap gap-1 overflow-x-auto border-b border-[#45424d]">
              {(["STANDINGS", "GROUPS", "TEAMS", "POV", "RULES", "ROOM"] as const).map((tKey) => (
                <button
                  key={tKey}
                  type="button"
                  onClick={() => setTab(tKey)}
                  className={`relative shrink-0 whitespace-nowrap px-3.5 py-3 font-mono text-[11px] font-semibold uppercase tracking-widest transition sm:px-4 sm:text-xs ${
                    tab === tKey ? "text-[#fcfbfc]" : "text-[#a2a1a6] hover:text-[#fcfbfc]"
                  }`}
                >
                  {tKey === "ROOM" ? "Room ID / Pass" : tKey === "POV" ? "POV Verify" : tKey}
                  {tab === tKey && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#7225ba]" />}
                </button>
              ))}
            </div>

            {tab === "STANDINGS" && (
              <LivePointsTable
                slug={tournament.slug}
                initialStandings={initialStandings}
                initialFeed={tournament.feed}
                initialIsLive={tournament.isLive}
                initialActiveMatch={tournament.activeMatchNumber}
                initialBooyahBanner={tournament.booyahBanner ?? null}
                theme="dark"
                qualifyTopN={tournament.qualifyTopN ?? 0}
                rushTargetPts={tournament.rushTargetPts ?? 0}
              />
            )}

            {tab === "GROUPS" && (
              <div className="space-y-4">
                {(tournament.stages && tournament.stages.length > 0
                  ? tournament.stages
                  : [
                      {
                        id: "default-gf",
                        name: "Main Lobby Finals",
                        stage: "GRAND_FINALS" as const,
                        status: tournament.isLive ? ("LIVE" as const) : ("PENDING" as const),
                        maxTeams: tournament.maxSlots,
                        advanceCount: 1,
                        teamIds: teams.map((x) => x.id),
                      },
                    ]
                ).map((stg) => (
                  <div key={stg.id} className="border border-[#45424d] bg-[#24232a] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#45424d]/70 pb-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#fcdfd2]">
                          {stg.stage.replace("_", " ")} · Top {stg.advanceCount} Advance
                        </p>
                        <h3 className="font-[var(--font-display)] text-2xl font-[600] tracking-[-0.01em] text-[#fcfbfc]">
                          {stg.name}
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-1 font-mono text-[10px] font-[600] tracking-[-0.01em] ${
                          stg.status === "LIVE"
                            ? "bg-[#fcfbfc] text-[#18171d]"
                            : stg.status === "COMPLETED"
                            ? "bg-[#3a3a3f] text-[#fcdfd2]"
                            : "bg-white/10 text-[#f7f7f5]"
                        }`}
                      >
                        {stg.status}
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {stg.teamIds.map((tid) => {
                        const found = teams.find((t) => t.id === tid);
                        return (
                          <div
                            key={tid}
                            className="flex items-center gap-2 border border-[#45424d]/70 bg-[#18171d] px-3 py-2 text-xs text-[#fcfbfc]"
                          >
                            <span
                              className="h-3.5 w-1"
                              style={{ backgroundColor: found?.logoAccent || "#7759c2" }}
                            />
                            <span className="truncate font-medium">
                              {found?.name || tid}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "POV" && (
              <div className="space-y-6">
                <div className="border border-[#45424d] bg-[#24232a] p-6">
                  <h2 className="flex items-center gap-2 font-[var(--font-display)] text-2xl font-[600] tracking-[-0.01em] text-[#fcfbfc]">
                    <Video className="h-5 w-5 text-[#fc6d26]" />
                    Mandatory Match POV Submission
                  </h2>
                  <p className="mt-1 text-xs text-[#a2a1a6]">
                    Submit your unlisted YouTube or Google Drive screen recording (`https://`). Only
                    referees/admins and you can view the private video URL.
                  </p>
                  {user ? (
                    <form onSubmit={submitPov} className="mt-4 grid gap-3 sm:grid-cols-4">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={povMatch}
                        onChange={(e) => setPovMatch(Number(e.target.value) || 1)}
                        placeholder="Match #"
                        className="border border-[#45424d] bg-[#18171d] px-3 py-2 font-mono text-xs text-[#fcfbfc]"
                      />
                      <input
                        type="url"
                        required
                        value={povUrl}
                        onChange={(e) => setPovUrl(e.target.value)}
                        placeholder="https://youtube.com/watch?v=..."
                        className="sm:col-span-3 border border-[#45424d] bg-[#18171d] px-3 py-2 font-mono text-xs text-[#fcfbfc]"
                      />
                      <input
                        type="text"
                        value={povNote}
                        onChange={(e) => setPovNote(e.target.value)}
                        placeholder="Optional note (device, FPS, timestamp)"
                        className="sm:col-span-3 border border-[#45424d] bg-[#18171d] px-3 py-2 text-xs text-[#fcfbfc]"
                      />
                      <button
                        type="submit"
                        className="rounded-[4px] bg-[#fcfbfc] py-2 text-[13px] font-[660] text-[#18171d] hover:bg-[#e8e7eb]"
                      >
                        Submit POV
                      </button>
                    </form>
                  ) : (
                    <p className="mt-3 text-xs text-[#a2a1a6]">
                      <Link href="/login" className="text-[#fcdfd2] underline">Sign in</Link> to submit match POV recordings.
                    </p>
                  )}
                </div>

                <div className="border border-[#45424d] bg-[#24232a]">
                  <div className="border-b border-[#45424d]/70 px-5 py-3 font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                    Verification Log ({povList.length})
                  </div>
                  <div className="divide-y divide-[#45424d]/70">
                    {povList.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
                        <div>
                          <span className="font-semibold text-[#fcfbfc]">{p.teamName}</span>
                          <span className="ml-2 font-mono text-[10px] text-[#a2a1a6]">
                            Match {p.matchNumber} · by {p.submittedByIgn}
                          </span>
                          {p.adminNote && <p className="mt-0.5 text-[11px] text-[#a2a1a6]">{p.adminNote}</p>}
                        </div>
                        <span
                          className={`px-2 py-0.5 font-mono text-[10px] font-[600] tracking-[-0.01em] ${
                            p.status === "VERIFIED"
                              ? "bg-emerald-500/20 text-[#fcdfd2]"
                              : p.status === "FLAGGED"
                              ? "bg-red-500/20 text-red-300"
                              : "bg-[#fcfbfc]/20 text-[#fcdfd2]"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "TEAMS" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {teams.map((tm, i) => (
                  <div
                    key={tm.id}
                    className="flex items-center justify-between border border-[#45424d] bg-[#24232a] px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-[#a2a1a6]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="h-6 w-1" style={{ backgroundColor: tm.logoAccent }} />
                      <div>
                        <p className="font-semibold text-[#fcfbfc]">{tm.name}</p>
                        <p className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                          [{tm.tag}] · {tm.region}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "RULES" && (
              <div className="border border-[#45424d] bg-[#24232a] p-6">
                <h2 className="flex items-center gap-2 font-[var(--font-display)] text-2xl font-[600] tracking-[-0.01em] text-[#fcfbfc]">
                  <ShieldCheck className="h-5 w-5 text-[#fc6d26]" />
                  Rulebook &amp; Fair Play
                </h2>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#f7f7f5]">
                  {tournament.rules.map((r, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="font-mono text-xs text-[#fcdfd2]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tab === "ROOM" && (
              <div className="border border-[#45424d] bg-[#24232a] p-6">
                {roomCreds ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
                      <span className="font-mono text-xs font-[600] tracking-[-0.01em] tracking-wider text-[#fcdfd2]">
                        Credentials Unlocked ({roomCreds.serverRegion})
                      </span>
                      <span className="font-mono text-[10px] text-[#f7f7f5]">
                        {roomCreds.released ? "RELEASED" : "STAFF PREVIEW"}
                      </span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="border border-[#45424d] bg-[#18171d] p-4">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                          Room ID
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-2xl font-bold text-[#fcfbfc]">
                            {roomCreds.roomId}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(roomCreds.roomId, "Room ID")}
                            className="border border-[#45424d] p-2 text-[#f7f7f5] hover:text-[#fcfbfc]"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="border border-[#45424d] bg-[#18171d] p-4">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                          Password
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-2xl font-bold text-[#fcdfd2]">
                            {roomCreds.roomPassword}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(roomCreds.roomPassword, "Password")}
                            className="border border-[#45424d] p-2 text-[#f7f7f5] hover:text-[#fcfbfc]"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-[#a2a1a6]">{roomCreds.checkInNote}</p>
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <Lock className="mx-auto h-8 w-8 text-[#a2a1a6]" />
                    <h3 className="mt-3 font-[var(--font-display)] text-2xl font-[600] tracking-[-0.01em] text-[#fcfbfc]">
                      Room Vault Locked
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#a2a1a6]">
                      Room ID &amp; password are gated server-side and revealed strictly to registered
                      squad members once released by tournament admins.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-6 lg:col-span-4">
            <MatchHostChat slug={tournament.slug} />

            <div className="border border-[#45424d] bg-[#24232a] p-6">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#fcdfd2]" />
                <h2 className="font-[var(--font-display)] text-2xl font-[600] tracking-[-0.01em] text-[#fcfbfc]">
                  Prize Distribution
                </h2>
              </div>
              <p className="mt-2 font-[var(--font-display)] text-4xl font-extrabold text-[#fcdfd2] tabular-nums">
                {formatInr(tournament.prizePoolInr)}
              </p>
              <div className="mt-5 divide-y divide-[#45424d]/70 border-t border-[#45424d]/70">
                {tournament.prizeBreakdown.map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="text-[#f7f7f5]">{item.label}</span>
                    <span className="font-mono font-semibold text-[#fcfbfc] tabular-nums">
                      {formatInr(item.amountInr)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-[#a2a1a6]">
                Prizes are distributed directly by the tournament admin after match verification.
              </p>
            </div>

            <div className="border border-[#45424d] bg-[#24232a] p-6">
              <h3 className="flex items-center gap-2 font-[var(--font-display)] text-xl font-[600] tracking-[-0.01em] text-[#fcfbfc]">
                <Mic className="h-4 w-4 text-[#fc6d26]" />
                Lobby Voice Check-In
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#a2a1a6]">
                Join the tournament voice lobby for announcements and squad callouts.
              </p>
              <Link
                href={`/voice?room=${encodeURIComponent(tournament.slug)}`}
                className="mt-4 block border border-[#45424d] py-2.5 text-center font-mono text-xs uppercase tracking-wider text-[#fcfbfc] transition hover:border-[#7225ba] hover:text-[#fc6d26]"
              >
                Open Voice Channel
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <RegisterSquadModal
        tournamentSlug={tournament.slug}
        tournamentTitle={tournament.title}
        tournamentFormat={tournament.format as "SQUAD" | "DUO" | "SOLO"}
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onSuccess={loadPrivateState}
      />
    </div>
  );
}
