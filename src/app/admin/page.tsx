"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  Database,
  ExternalLink,
  Hash,
  KeyRound,
  Lock,
  Megaphone,
  Menu,
  Mic,
  Pencil,
  Plus,
  Radio,
  Search,
  ShieldAlert,
  Trash2,
  Trophy,
  Tv,
  Users,
  X,
} from "lucide-react";
import { AdminCafePhotos } from "@/components/admin-cafe-photos";
import { AdminImagePicker } from "@/components/admin-image-picker";
import { AdminLobbiesManager } from "@/components/admin-lobbies-manager";
import { AdminNewsManager } from "@/components/admin-news-manager";
import { AdminOverlayStudio } from "@/components/admin-overlay-studio";
import { BrandLogo } from "@/components/brand-logo";
import { MatchHostChat } from "@/components/match-host-chat";
import { useAuth } from "@/components/providers";
import { VoiceRoomPanel } from "@/components/voice-room-panel";
import { apiFetch, formatInr } from "@/lib/client-api";
import { getPlacementPoints, OFFICIAL_FFWS_PRESET } from "@/lib/scoring";
import { FREE_FIRE_MAPS } from "@/lib/site-config";
import type { NormalizedLobby } from "@/lib/lobbies";
import type {
  AuditLog,
  DisputeReport,
  DisputeStatus,
  NewsPost,
  PovSubmission,
  PublicUser,
  StandingRow,
  Team,
  Tournament,
  TournamentFormat,
  TournamentStatus,
  UserRole,
  VoiceChannel,
} from "@/lib/types";

interface AdminOverviewData {
  metrics: {
    totalPlayers: number;
    totalTeams: number;
    totalTournaments: number;
    liveTournamentsCount: number;
  };
  tournaments: (Tournament & { standings: StandingRow[] })[];
  teams: Team[];
  players: PublicUser[];
  povSubmissions?: PovSubmission[];
  disputes?: DisputeReport[];
  newsPosts?: NewsPost[];
  cafePhotos?: { pcArena?: string; consoleLounge?: string };
  scrimSlots?: NormalizedLobby[];
  voiceChannels?: VoiceChannel[];
  auditLogs: AuditLog[];
  integrations: {
    backend: string;
    livekitConfigured: boolean;
  };
}

type TournamentFormState = {
  title: string;
  subtitle: string;
  tier: Tournament["tier"];
  game: Tournament["game"];
  format: TournamentFormat;
  entryFeeInr: number;
  prizePoolInr: number;
  maxSlots: number;
  maps: string[];
  coverImage: string;
  stage: NonNullable<Tournament["stage"]>;
  qualifyTopN: number;
  rushTargetPts: number;
};

const EMPTY_TOURNAMENT_FORM: TournamentFormState = {
  title: "",
  subtitle: "Open Lobby — Official FFWS Scoring",
  tier: "DAILY SCRIM",
  game: "Free Fire MAX",
  format: "SQUAD",
  entryFeeInr: 0,
  prizePoolInr: 0,
  maxSlots: 12,
  maps: ["Bermuda", "Purgatory", "Kalahari"],
  coverImage: "",
  stage: "OPEN",
  qualifyTopN: 0,
  rushTargetPts: 0,
};

type SectionKey = "LIVE" | "TOURNAMENTS" | "LOBBIES" | "OVERLAYS" | "MANAGE";
type LiveSubTab = "SCORING" | "ROOM" | "STANDINGS" | "COMMS";
type ManageSubTab = "PLAYERS" | "VOICE" | "POV" | "REPORTS" | "NEWS" | "CAFE" | "AUDIT";

export default function AdminPage() {
  const { user, loading, pushToast } = useAuth();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [section, setSection] = useState<SectionKey>("LIVE");
  const [liveSub, setLiveSub] = useState<LiveSubTab>("SCORING");
  const [manageSub, setManageSub] = useState<ManageSubTab>("PLAYERS");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Live Ops state
  const [selectedSlug, setSelectedSlug] = useState("");
  const [streamUrlInput, setStreamUrlInput] = useState("");
  const [matchNum, setMatchNum] = useState(1);
  const [matchMap, setMatchMap] = useState<string>("Bermuda");
  const [scores, setScores] = useState<Record<string, { placement: number; kills: number }>>({});
  const [roomId, setRoomId] = useState("");
  const [roomPass, setRoomPass] = useState("");
  const [roomReleased, setRoomReleased] = useState(false);
  const [announcementText, setAnnouncementText] = useState("");
  const [publishingScores, setPublishingScores] = useState(false);

  // Tournaments modal state
  const [trnForm, setTrnForm] = useState<TournamentFormState>(EMPTY_TOURNAMENT_FORM);
  const [editingTrnSlug, setEditingTrnSlug] = useState<string | null>(null);
  const [trnModalOpen, setTrnModalOpen] = useState(false);
  const [savingTrn, setSavingTrn] = useState(false);
  const [expandedTrnId, setExpandedTrnId] = useState<string | null>(null);
  const [confirmDeleteTrnSlug, setConfirmDeleteTrnSlug] = useState<string | null>(null);

  // Manage states
  const [playerQuery, setPlayerQuery] = useState("");
  const [playerFilter, setPlayerFilter] = useState<"ALL" | "VERIFIED" | "PENDING" | "BANNED">("ALL");
  const [banTargetId, setBanTargetId] = useState<string | null>(null);
  const [banReason, setBanReason] = useState("");
  const [confirmDeleteVoiceId, setConfirmDeleteVoiceId] = useState<string | null>(null);
  const [povFilter, setPovFilter] = useState<"ALL" | "PENDING" | "VERIFIED" | "FLAGGED">("ALL");
  const [auditQuery, setAuditQuery] = useState("");
  const [disputeFilter, setDisputeFilter] = useState<"ALL" | DisputeStatus>("ALL");
  const [advanceTopN, setAdvanceTopN] = useState(4);
  const [advanceStage, setAdvanceStage] = useState<"SEMIS" | "FINALS">("FINALS");
  const [advancing, setAdvancing] = useState(false);

  const isStaff =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "SCORER";
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const hydrateMatch = (
    tournament: Tournament & { standings: StandingRow[] },
    targetMatchNumber: number
  ) => {
    const existingMatch = tournament.matches.find((m) => m.matchNumber === targetMatchNumber);
    setMatchMap(
      existingMatch?.map ||
        tournament.maps[(targetMatchNumber - 1) % Math.max(1, tournament.maps.length)] ||
        "Bermuda"
    );

    const nextScores: Record<string, { placement: number; kills: number }> = {};
    tournament.registeredTeamIds.forEach((tid, idx) => {
      nextScores[tid] = { placement: Math.min(12, idx + 1), kills: 0 };
    });
    if (existingMatch && existingMatch.results.length > 0) {
      existingMatch.results.forEach((r) => {
        nextScores[r.teamId] = { placement: r.placement, kills: r.kills };
      });
    }
    setScores(nextScores);
  };

  const hydrateTournament = (
    tournament: Tournament & { standings: StandingRow[] },
    preferredMatchNum?: number
  ) => {
    const targetMatch = preferredMatchNum ?? tournament.activeMatchNumber;
    setSelectedSlug(tournament.slug);
    setStreamUrlInput(tournament.streamUrl);
    setMatchNum(targetMatch);
    setRoomId(tournament.roomCredentials.roomId);
    setRoomPass(tournament.roomCredentials.roomPassword);
    setRoomReleased(tournament.roomCredentials.released);
    hydrateMatch(tournament, targetMatch);
  };

  const loadOverview = async (preferredSlug?: string, preferredMatchNum?: number) => {
    const res = await apiFetch<AdminOverviewData>("/api/admin/overview");
    if (!res.ok) return;
    setData(res.data);

    const lookupSlug = preferredSlug ?? selectedSlug;
    const active =
      res.data.tournaments.find((t) => t.slug === lookupSlug) ||
      res.data.tournaments.find((t) => t.isLive || t.status === "LIVE") ||
      res.data.tournaments[0];

    if (active) {
      hydrateTournament(active, preferredMatchNum);
    } else {
      setSelectedSlug("");
      setStreamUrlInput("");
      setScores({});
      setRoomId("");
      setRoomPass("");
      setRoomReleased(false);
    }
  };

  useEffect(() => {
    if (!loading && isStaff) {
      loadOverview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isStaff]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-120px)] bg-[#18171d]">
        <div className="mx-auto max-w-[1440px] px-4 py-20 font-mono text-[13px] text-[#a2a1a6]">
          Loading admin console...
        </div>
      </div>
    );
  }

  if (!user || !isStaff) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#fc6d26]" />
        <h1 className="type-h2 mt-4 text-[#18171d]">Admin panel</h1>
        <p className="mt-3 text-[15px] text-[#74717a]">
          Sign in with an Admin or Scorer account to manage tournaments, scrims, players, and live scoring.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign in with staff account
        </Link>
      </div>
    );
  }

  const activeTournament = data?.tournaments.find((t) => t.slug === selectedSlug);
  const activeTeams =
    data?.teams.filter((tm) => activeTournament?.registeredTeamIds.includes(tm.id)) || [];

  const scrimsCount = data?.scrimSlots?.length ?? 0;
  const customVoiceChannels = (data?.voiceChannels ?? []).filter((c) => !c.isSystem);
  const systemVoiceChannels = (data?.voiceChannels ?? []).filter((c) => c.isSystem);
  const pendingPovCount = (data?.povSubmissions ?? []).filter((p) => p.status === "PENDING").length;

  const inputCls =
    "h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[13px] text-[#fcfbfc] placeholder:text-[#a2a1a6] focus:border-[#7759c2] focus:outline-none";
  const labelCls = "mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]";

  // Handlers
  const handleSelectTournament = (slug: string) => {
    const found = data?.tournaments.find((t) => t.slug === slug);
    if (found) hydrateTournament(found);
  };

  const handleMatchNumChange = (nextNum: number) => {
    const clamped = Math.max(1, Math.min(20, nextNum || 1));
    setMatchNum(clamped);
    if (activeTournament) hydrateMatch(activeTournament, clamped);
  };

  const handleToggleLive = async (nextLive: boolean) => {
    if (!activeTournament) return;
    const res = await apiFetch(`/api/tournaments/${encodeURIComponent(activeTournament.slug)}`, {
      method: "PATCH",
      body: JSON.stringify({
        isLive: nextLive,
        status: nextLive ? "LIVE" : activeTournament.status === "LIVE" ? "OPEN" : activeTournament.status,
        streamUrl: streamUrlInput,
        activeMatchNumber: matchNum,
      }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Update failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: nextLive ? "Stream is now LIVE" : "Stream offline" });
    loadOverview(activeTournament.slug, matchNum);
  };

  const handleSaveStreamUrl = async () => {
    if (!activeTournament) return;
    const res = await apiFetch(`/api/tournaments/${encodeURIComponent(activeTournament.slug)}`, {
      method: "PATCH",
      body: JSON.stringify({ streamUrl: streamUrlInput.trim() }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: "Stream URL saved" });
    loadOverview(activeTournament.slug, matchNum);
  };

  const handleClearBooyah = async () => {
    if (!activeTournament) return;
    const res = await apiFetch(`/api/tournaments/${encodeURIComponent(activeTournament.slug)}`, {
      method: "PATCH",
      body: JSON.stringify({ clearBooyahBanner: true }),
    });
    if (!res.ok) return;
    pushToast({ tone: "success", title: "Booyah banner cleared" });
    loadOverview(activeTournament.slug, matchNum);
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTournament || !announcementText.trim()) return;
    const res = await apiFetch(`/api/tournaments/${encodeURIComponent(activeTournament.slug)}`, {
      method: "PATCH",
      body: JSON.stringify({ announcement: announcementText.trim() }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Notice failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: "Announcement pushed live" });
    setAnnouncementText("");
    loadOverview(activeTournament.slug, matchNum);
  };

  const handlePublishScores = async () => {
    if (!activeTournament || activeTeams.length === 0) return;
    const results = activeTeams.map((tm, idx) => ({
      teamId: tm.id,
      placement: scores[tm.id]?.placement || Math.min(12, idx + 1),
      kills: scores[tm.id]?.kills || 0,
    }));

    setPublishingScores(true);
    const res = await apiFetch(
      `/api/tournaments/${encodeURIComponent(activeTournament.slug)}/matches`,
      {
        method: "POST",
        body: JSON.stringify({
          matchNumber: matchNum,
          map: matchMap,
          status: "COMPLETED",
          triggerBooyahBanner: true,
          results,
        }),
      }
    );
    setPublishingScores(false);

    if (!res.ok) {
      pushToast({ tone: "error", title: "Score push failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: `Match ${matchNum} published live` });
    loadOverview(activeTournament.slug, matchNum);
  };

  const handleSaveRoom = async (released: boolean) => {
    if (!activeTournament) return;
    const res = await apiFetch(
      `/api/tournaments/${encodeURIComponent(activeTournament.slug)}/room`,
      {
        method: "PATCH",
        body: JSON.stringify({
          roomId,
          roomPassword: roomPass,
          released,
          serverRegion: "India",
          checkInNote: "Join custom room 10 mins prior to match lock.",
        }),
      }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Room update failed", detail: res.data.error });
      return;
    }
    setRoomReleased(released);
    pushToast({ tone: "success", title: released ? "Room ID released" : "Room vault locked" });
  };

  const toggleTrnMap = (map: string) => {
    setTrnForm((prev) => {
      const exists = prev.maps.includes(map);
      if (exists && prev.maps.length === 1) return prev;
      return {
        ...prev,
        maps: exists ? prev.maps.filter((m) => m !== map) : [...prev.maps, map].slice(0, 6),
      };
    });
  };

  const openNewTournament = () => {
    setEditingTrnSlug(null);
    setTrnForm(EMPTY_TOURNAMENT_FORM);
    setTrnModalOpen(true);
  };

  const openEditTournament = (t: Tournament) => {
    setEditingTrnSlug(t.slug);
    setConfirmDeleteTrnSlug(null);
    setTrnForm({
      title: t.title,
      subtitle: t.subtitle,
      tier: t.tier,
      game: t.game,
      format: t.format,
      entryFeeInr: t.entryFeeInr,
      prizePoolInr: t.prizePoolInr,
      maxSlots: t.maxSlots,
      maps: t.maps.length > 0 ? t.maps : ["Bermuda", "Purgatory", "Kalahari"],
      coverImage: t.coverImage || "",
      stage: t.stage || "OPEN",
      qualifyTopN: t.qualifyTopN ?? 0,
      rushTargetPts: t.rushTargetPts ?? 0,
    });
    setTrnModalOpen(true);
  };

  const handleSubmitTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTrn(true);

    const payload = {
      title: trnForm.title.trim(),
      subtitle: trnForm.subtitle.trim(),
      tier: trnForm.tier,
      game: trnForm.game,
      format: trnForm.format,
      entryFeeInr: Number(trnForm.entryFeeInr),
      prizePoolInr: Number(trnForm.prizePoolInr),
      maxSlots: Number(trnForm.maxSlots),
      maps: trnForm.maps,
      coverImage: trnForm.coverImage.trim(),
      stage: trnForm.stage,
      qualifyTopN: Number(trnForm.qualifyTopN) || 0,
      rushTargetPts: Number(trnForm.rushTargetPts) || 0,
    };

    const res = editingTrnSlug
      ? await apiFetch(`/api/tournaments/${encodeURIComponent(editingTrnSlug)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      : await apiFetch("/api/tournaments", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            startAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
            endAt: new Date(Date.now() + 28 * 3600 * 1000).toISOString(),
          }),
        });
    setSavingTrn(false);

    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", detail: res.data.error });
      return;
    }
    pushToast({
      tone: "success",
      title: editingTrnSlug ? "Tournament updated" : "Tournament created",
    });
    const prevEdit = editingTrnSlug;
    setTrnModalOpen(false);
    setEditingTrnSlug(null);
    loadOverview(prevEdit ?? undefined);
  };

  const handleQuickTournamentStatus = async (slug: string, status: TournamentStatus) => {
    const res = await apiFetch(`/api/tournaments/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: JSON.stringify({ status, isLive: status === "LIVE" }),
    });
    if (!res.ok) return;
    pushToast({ tone: "success", title: `Marked ${status}` });
    loadOverview(slug);
  };

  const handleDeleteTournament = async (slug: string, title: string) => {
    const res = await apiFetch(`/api/tournaments/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Delete failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: "Tournament deleted", detail: title });
    setConfirmDeleteTrnSlug(null);
    loadOverview(selectedSlug === slug ? "" : selectedSlug);
  };

  const handlePlayerPatch = async (
    id: string,
    patch: { verified?: boolean; banned?: boolean; banReason?: string; role?: UserRole }
  ) => {
    const res = await apiFetch(`/api/players/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Update failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: patch.banned ? "Player banned" : "Player updated" });
    setBanTargetId(null);
    setBanReason("");
    loadOverview();
  };

  const handleDeleteVoiceChannel = async (id: string, name: string) => {
    const res = await apiFetch(`/api/voice/channels/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Delete failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: "Room closed", detail: name });
    setConfirmDeleteVoiceId(null);
    loadOverview();
  };

  const handlePovAction = async (slug: string, id: string, status: "VERIFIED" | "FLAGGED") => {
    const res = await apiFetch(
      `/api/tournaments/${encodeURIComponent(slug)}/pov/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status,
          adminNote: status === "VERIFIED" ? "POV verified clean." : "Flagged for review.",
        }),
      }
    );
    if (!res.ok) return;
    pushToast({ tone: "success", title: `POV marked ${status}` });
    loadOverview();
  };

  const handleAdvanceStage = async () => {
    if (!activeTournament) return;
    setAdvancing(true);
    const res = await apiFetch<{ tournament: Tournament; promotedCount: number }>(
      `/api/tournaments/${encodeURIComponent(activeTournament.slug)}/advance`,
      {
        method: "POST",
        body: JSON.stringify({
          nextStage: advanceStage,
          topN: Number(advanceTopN) || 4,
        }),
      }
    );
    setAdvancing(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not advance", detail: res.data.error });
      return;
    }
    pushToast({
      tone: "success",
      title: `Created ${advanceStage === "SEMIS" ? "Semis" : "Grand Finals"}`,
      detail: `Advanced top ${res.data.promotedCount} squads.`,
    });
    loadOverview(res.data.tournament.slug);
  };

  const handleDisputeAction = async (id: string, status: DisputeStatus) => {
    const res = await apiFetch(`/api/disputes/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Update failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: `Report marked ${status}` });
    loadOverview();
  };

  const openDisputesCount = (data?.disputes ?? []).filter((d) => d.status === "OPEN").length;
  const filteredDisputes = (data?.disputes ?? []).filter((d) =>
    disputeFilter === "ALL" ? true : d.status === disputeFilter
  );

  const filteredPlayers = (data?.players ?? []).filter((p) => {
    if (playerFilter === "VERIFIED" && (!p.verified || p.banned)) return false;
    if (playerFilter === "PENDING" && (p.verified || p.banned)) return false;
    if (playerFilter === "BANNED" && !p.banned) return false;
    if (!playerQuery.trim()) return true;
    const q = playerQuery.trim().toLowerCase();
    return (
      p.ign.toLowerCase().includes(q) ||
      p.ffUid.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q)
    );
  });

  const filteredPov = (data?.povSubmissions ?? []).filter((p) =>
    povFilter === "ALL" ? true : p.status === povFilter
  );

  const filteredAudit = (data?.auditLogs ?? []).filter((log) => {
    if (!auditQuery.trim()) return true;
    const q = auditQuery.trim().toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.summary.toLowerCase().includes(q) ||
      log.actorIgn.toLowerCase().includes(q)
    );
  });

  const navItems: { key: SectionKey; label: string; icon: typeof Radio; count?: number }[] = [
    { key: "LIVE", label: "Live & Scoring", icon: Radio },
    { key: "TOURNAMENTS", label: "Tournaments", icon: Trophy, count: data?.metrics.totalTournaments },
    { key: "LOBBIES", label: "Scrims & Rush", icon: Radio, count: scrimsCount },
    { key: "OVERLAYS", label: "OBS Overlays", icon: Tv },
    {
      key: "MANAGE",
      label: "People & Logs",
      icon: Users,
      count: pendingPovCount > 0 ? pendingPovCount : undefined,
    },
  ];

  const activeNavLabel = navItems.find((i) => i.key === section)?.label || "Admin";

  return (
    <div className="min-h-[calc(100vh-120px)] bg-[#18171d] text-[#fcfbfc]">
      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between border-b border-[#45424d] bg-[#24232a] px-4 py-3 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#45424d] bg-[#18171d] text-[#fcfbfc]"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <p className="truncate font-mono text-[10px] uppercase tracking-wider text-[#fcdfd2]">
              Admin Panel
            </p>
            <p className="truncate text-[14px] font-[660] text-[#fcfbfc]">{activeNavLabel}</p>
          </div>
        </div>
        <span className="shrink-0 font-mono text-[10px] uppercase text-[#a2a1a6]">{user.ign}</span>
      </div>

      <div className="mx-auto flex min-h-[calc(100vh-120px)] max-w-[1440px]">
        {/* Mobile Backdrop */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-[75] bg-[#18171d]/80 backdrop-blur-xs lg:hidden"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* Responsive Sidebar */}
        <aside
          className={`flex shrink-0 flex-col justify-between border-r border-[#45424d] bg-[#212028] ${
            drawerOpen
              ? "fixed inset-y-0 left-0 z-[80] flex w-[260px] overflow-y-auto shadow-2xl lg:static lg:z-auto lg:w-[235px] lg:shadow-none"
              : "hidden lg:flex lg:w-[235px]"
          }`}
        >
          <div className="p-4">
            <div className="flex items-center justify-between border-b border-[#45424d] pb-4">
              <div className="flex items-center gap-2.5">
                <BrandLogo className="h-8 w-8" inverted />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-[660] text-[#fcfbfc]">Admin Panel</p>
                  <p className="truncate font-mono text-[10px] uppercase text-[#a2a1a6]">
                    {user.role}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="rounded-[4px] border border-[#45424d] p-1 text-[#a2a1a6] lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="mt-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSection(item.key);
                      setDrawerOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-[4px] px-3 py-2.5 text-left text-[13px] transition ${
                      active
                        ? "border-l-2 border-[#7225ba] bg-[#3a3a3f] font-[660] text-[#fcfbfc]"
                        : "text-[#a2a1a6] hover:bg-white/[0.05] hover:text-[#fcfbfc]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </span>
                    {item.count !== undefined && (
                      <span className="font-mono text-[10px] text-[#fcdfd2]">{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 border-t border-[#45424d] pt-4">
              <p className="mb-2 px-2 font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                Tools
              </p>
              <div className="space-y-1 text-[13px]">
                <Link
                  href="/desk"
                  className="flex items-center gap-2.5 rounded-[4px] px-3 py-2 text-[#a2a1a6] hover:bg-white/[0.05] hover:text-[#fcfbfc]"
                >
                  <Database className="h-4 w-4 text-[#fc6d26]" /> Data Desk ↗
                </Link>
                <Link
                  href="/match-explorer"
                  className="flex items-center gap-2.5 rounded-[4px] px-3 py-2 text-[#a2a1a6] hover:bg-white/[0.05] hover:text-[#fcfbfc]"
                >
                  <Search className="h-4 w-4 text-[#fc6d26]" /> Match Explorer ↗
                </Link>
                <Link
                  href="/voice"
                  className="flex items-center gap-2.5 rounded-[4px] px-3 py-2 text-[#a2a1a6] hover:bg-white/[0.05] hover:text-[#fcfbfc]"
                >
                  <Mic className="h-4 w-4" /> Voice Server ↗
                </Link>
              </div>
            </div>
          </div>

          {data && (
            <div className="border-t border-[#45424d] p-4 font-mono text-[10px] uppercase text-[#a2a1a6]">
              <div className="flex justify-between">
                <span>DB</span>
                <span className="text-[#fcfbfc]">{data.integrations.backend}</span>
              </div>
              <div className="mt-1.5 flex justify-between">
                <span>Voice</span>
                <span className="text-[#fcdfd2]">
                  {data.integrations.livekitConfigured ? "LiveKit" : "Preview"}
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* ============ SECTION 1: LIVE & SCORING ============ */}
          {section === "LIVE" && data && (
            <div className="space-y-6">
              {/* Quiet 4-stat summary */}
              <div className="grid grid-cols-2 gap-px border border-[#45424d] bg-[#45424d] sm:grid-cols-4">
                {[
                  { label: "Live", value: data.metrics.liveTournamentsCount, accent: true },
                  { label: "Tournaments", value: data.metrics.totalTournaments },
                  { label: "Scrims & Rush", value: scrimsCount },
                  { label: "Users", value: data.metrics.totalPlayers },
                ].map((m) => (
                  <div key={m.label} className="bg-[#24232a] px-4 py-3.5 sm:px-5 sm:py-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                      {m.label}
                    </p>
                    <p
                      className={`mt-1 font-mono text-[24px] font-medium leading-none tabular-nums sm:text-[28px] ${
                        m.accent ? "text-[#fc6d26]" : "text-[#fcfbfc]"
                      }`}
                    >
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              {!activeTournament ? (
                <div className="border border-[#45424d] bg-[#24232a] px-6 py-16 text-center text-[14px] text-[#a2a1a6]">
                  No tournaments yet. Go to{" "}
                  <button
                    type="button"
                    onClick={() => setSection("TOURNAMENTS")}
                    className="text-[#fcdfd2] underline"
                  >
                    Tournaments
                  </button>{" "}
                  to create one.
                </div>
              ) : (
                <>
                  {/* Compact Stream Header Card */}
                  <div className="space-y-4 border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <select
                        value={selectedSlug}
                        onChange={(e) => handleSelectTournament(e.target.value)}
                        aria-label="Select tournament"
                        className="h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[14px] font-[600] text-[#fcfbfc] sm:max-w-sm"
                      >
                        {data.tournaments.map((t) => (
                          <option key={t.id} value={t.slug}>
                            {t.title} ({t.status})
                          </option>
                        ))}
                      </select>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleLive(!activeTournament.isLive)}
                          className={`h-[42px] flex-1 rounded-[4px] px-4 text-[13px] font-[660] sm:flex-none ${
                            activeTournament.isLive
                              ? "border border-[#7225ba] bg-[#3a3a3f] text-[#fcfbfc]"
                              : "bg-[#fcfbfc] text-[#18171d]"
                          }`}
                        >
                          {activeTournament.isLive ? "End Stream" : "Go Live"}
                        </button>
                        <Link
                          href={`/live/${encodeURIComponent(activeTournament.slug)}`}
                          target="_blank"
                          className="inline-flex h-[42px] items-center gap-1.5 rounded-[4px] border border-[#45424d] px-3 font-mono text-[11px] uppercase text-[#fcfbfc] hover:border-[#fcfbfc]"
                        >
                          Watch <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={streamUrlInput}
                        onChange={(e) => setStreamUrlInput(e.target.value)}
                        placeholder="YouTube Live or HLS .m3u8 URL"
                        className={`${inputCls} flex-1 font-mono text-[12px]`}
                      />
                      <button
                        type="button"
                        onClick={handleSaveStreamUrl}
                        className="h-[42px] shrink-0 rounded-[4px] border border-[#45424d] px-4 font-mono text-[11px] uppercase text-[#fcfbfc] hover:border-[#fcfbfc]"
                      >
                        Save URL
                      </button>
                    </div>

                    {activeTournament.booyahBanner && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border border-[#fc6d26]/60 bg-[#18171d] px-3 py-2 font-mono text-[11px]">
                        <span className="text-[#fcdfd2]">
                          Booyah banner active: {activeTournament.booyahBanner.teamTag} (M
                          {activeTournament.booyahBanner.matchNumber})
                        </span>
                        <button
                          type="button"
                          onClick={handleClearBooyah}
                          className="rounded-[4px] border border-[#45424d] px-2.5 py-0.5 text-[10px] uppercase text-[#fcfbfc]"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Focused Sub-Tabs (ONE task at a time!) */}
                  <div className="flex flex-nowrap gap-1 overflow-x-auto border-b border-[#45424d]">
                    {(
                      [
                        { key: "SCORING", label: "Scoring" },
                        { key: "STANDINGS", label: "Standings" },
                        { key: "ROOM", label: "Room & Notice" },
                        { key: "COMMS", label: "Host Comms" },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setLiveSub(st.key)}
                        className={`relative shrink-0 whitespace-nowrap px-4 py-3 font-mono text-[11px] uppercase tracking-wider transition ${
                          liveSub === st.key
                            ? "text-[#fcfbfc]"
                            : "text-[#a2a1a6] hover:text-[#fcfbfc]"
                        }`}
                      >
                        {st.label}
                        {liveSub === st.key && (
                          <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#7225ba]" />
                        )}
                      </button>
                    ))}
                  </div>

                  {/* SUB: SCORING (Mobile Cards + Desktop Table) */}
                  {liveSub === "SCORING" && (
                    <div className="border border-[#45424d] bg-[#24232a]">
                      <div className="flex flex-col gap-3 border-b border-[#45424d] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div>
                          <h2 className="text-[18px] font-[660] text-[#fcfbfc]">
                            Match {matchNum} scoring
                          </h2>
                          <p className="text-[12px] text-[#a2a1a6]">
                            Updates live standings &amp; OBS overlays instantly.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] uppercase text-[#a2a1a6]">M#</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={matchNum}
                            onChange={(e) => handleMatchNumChange(Number(e.target.value))}
                            className="h-[38px] w-16 rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 font-mono text-[13px] text-[#fcfbfc]"
                          />
                          <select
                            value={matchMap}
                            onChange={(e) => setMatchMap(e.target.value)}
                            className="h-[38px] flex-1 rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 font-mono text-[12px] text-[#fcfbfc] sm:flex-none"
                          >
                            {FREE_FIRE_MAPS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {activeTeams.length === 0 ? (
                        <p className="px-4 py-12 text-center text-[13px] text-[#a2a1a6]">
                          No squads registered in this tournament yet.
                        </p>
                      ) : (
                        <>
                          {/* MOBILE CARDS (<md) */}
                          <div className="divide-y divide-[#45424d]/70 md:hidden">
                            {activeTeams.map((tm, idx) => {
                              const entry = scores[tm.id] || {
                                placement: Math.min(12, idx + 1),
                                kills: 0,
                              };
                              const pPts = getPlacementPoints(entry.placement, OFFICIAL_FFWS_PRESET);
                              const total = pPts + entry.kills;
                              return (
                                <div key={tm.id} className="space-y-3 p-4">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="truncate text-[15px] font-[660] text-[#fcfbfc]">
                                        {tm.name}
                                      </p>
                                      <p className="font-mono text-[10px] text-[#a2a1a6]">
                                        [{tm.tag}] · Place pts: {pPts}
                                      </p>
                                    </div>
                                    <span className="font-mono text-[22px] font-medium text-[#fcdfd2] tabular-nums">
                                      {total}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className={labelCls}>Place (1–12)</label>
                                      <input
                                        type="number"
                                        min={1}
                                        max={12}
                                        value={entry.placement}
                                        onChange={(e) =>
                                          setScores({
                                            ...scores,
                                            [tm.id]: {
                                              ...entry,
                                              placement: Math.max(
                                                1,
                                                Math.min(12, Number(e.target.value) || 1)
                                              ),
                                            },
                                          })
                                        }
                                        className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-center font-mono text-[14px] text-[#fcfbfc]"
                                      />
                                    </div>
                                    <div>
                                      <label className={labelCls}>Kills</label>
                                      <div className="flex gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setScores({
                                              ...scores,
                                              [tm.id]: {
                                                ...entry,
                                                kills: Math.max(0, entry.kills - 1),
                                              },
                                            })
                                          }
                                          className="h-[40px] w-10 rounded-[4px] border border-[#45424d] bg-[#18171d] font-mono text-[16px]"
                                        >
                                          −
                                        </button>
                                        <input
                                          type="number"
                                          min={0}
                                          max={60}
                                          value={entry.kills}
                                          onChange={(e) =>
                                            setScores({
                                              ...scores,
                                              [tm.id]: {
                                                ...entry,
                                                kills: Math.max(0, Number(e.target.value) || 0),
                                              },
                                            })
                                          }
                                          className="h-[40px] min-w-0 flex-1 rounded-[4px] border border-[#45424d] bg-[#18171d] text-center font-mono text-[14px] text-[#fcfbfc]"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setScores({
                                              ...scores,
                                              [tm.id]: { ...entry, kills: entry.kills + 1 },
                                            })
                                          }
                                          className="h-[40px] w-10 rounded-[4px] border border-[#45424d] bg-[#3a3a3f] font-mono text-[16px] text-[#fcdfd2]"
                                        >
                                          +
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* DESKTOP TABLE (md+) */}
                          <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-left">
                              <thead>
                                <tr className="border-b border-[#45424d]/70 bg-[#212028] font-mono text-[10px] uppercase tracking-wider text-[#a2a1a6]">
                                  <th className="px-5 py-3">Squad</th>
                                  <th className="px-3 py-3 text-center">Place (1–12)</th>
                                  <th className="px-3 py-3 text-center">Kills</th>
                                  <th className="px-3 py-3 text-center">Place Pts</th>
                                  <th className="px-5 py-3 text-right">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#45424d]/70">
                                {activeTeams.map((tm, idx) => {
                                  const entry = scores[tm.id] || {
                                    placement: Math.min(12, idx + 1),
                                    kills: 0,
                                  };
                                  const pPts = getPlacementPoints(
                                    entry.placement,
                                    OFFICIAL_FFWS_PRESET
                                  );
                                  return (
                                    <tr key={tm.id} className="hover:bg-white/[0.02]">
                                      <td className="px-5 py-2.5">
                                        <span className="text-[13px] font-[600] text-[#fcfbfc]">
                                          {tm.name}
                                        </span>
                                        <span className="ml-2 font-mono text-[10px] text-[#a2a1a6]">
                                          [{tm.tag}]
                                        </span>
                                      </td>
                                      <td className="px-3 py-2.5 text-center">
                                        <input
                                          type="number"
                                          min={1}
                                          max={12}
                                          value={entry.placement}
                                          onChange={(e) =>
                                            setScores({
                                              ...scores,
                                              [tm.id]: {
                                                ...entry,
                                                placement: Math.max(
                                                  1,
                                                  Math.min(12, Number(e.target.value) || 1)
                                                ),
                                              },
                                            })
                                          }
                                          className="h-[34px] w-16 rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 text-center font-mono text-[12px] text-[#fcfbfc]"
                                        />
                                      </td>
                                      <td className="px-3 py-2.5 text-center">
                                        <div className="inline-flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setScores({
                                                ...scores,
                                                [tm.id]: {
                                                  ...entry,
                                                  kills: Math.max(0, entry.kills - 1),
                                                },
                                              })
                                            }
                                            className="h-[34px] w-7 rounded-[4px] border border-[#45424d] bg-[#18171d] font-mono text-[13px]"
                                          >
                                            −
                                          </button>
                                          <input
                                            type="number"
                                            min={0}
                                            max={60}
                                            value={entry.kills}
                                            onChange={(e) =>
                                              setScores({
                                                ...scores,
                                                [tm.id]: {
                                                  ...entry,
                                                  kills: Math.max(0, Number(e.target.value) || 0),
                                                },
                                              })
                                            }
                                            className="h-[34px] w-14 rounded-[4px] border border-[#45424d] bg-[#18171d] text-center font-mono text-[12px] text-[#fcfbfc]"
                                          />
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setScores({
                                                ...scores,
                                                [tm.id]: { ...entry, kills: entry.kills + 1 },
                                              })
                                            }
                                            className="h-[34px] rounded-[4px] border border-[#45424d] bg-[#3a3a3f] px-2.5 font-mono text-[11px] text-[#fcdfd2]"
                                          >
                                            +1
                                          </button>
                                        </div>
                                      </td>
                                      <td className="px-3 py-2.5 text-center font-mono text-[12px] text-[#a2a1a6] tabular-nums">
                                        {pPts}
                                      </td>
                                      <td className="px-5 py-2.5 text-right font-mono text-[20px] font-medium text-[#fcdfd2] tabular-nums">
                                        {pPts + entry.kills}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}

                      <div className="flex flex-col gap-3 border-t border-[#45424d] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <span className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                          1st place automatically triggers OBS Booyah banner
                        </span>
                        <button
                          type="button"
                          disabled={activeTeams.length === 0 || publishingScores}
                          onClick={handlePublishScores}
                          className="btn-primary-inverse !h-[44px] w-full !px-6 !text-[14px] sm:w-auto"
                        >
                          {publishingScores
                            ? "Publishing..."
                            : `Publish Match ${matchNum} Live`}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* SUB: STANDINGS */}
                  {liveSub === "STANDINGS" && (
                    <div className="space-y-4">
                      {isAdmin && activeTournament.standings.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border border-[#45424d] bg-[#24232a] p-4">
                          <div>
                            <p className="font-mono text-[10px] uppercase text-[#fcdfd2]">
                              [ STAGE ADVANCE ]
                            </p>
                            <p className="mt-0.5 text-[13px] text-[#fcfbfc]">
                              Promote top squads into a new Semis or Grand Finals lobby.
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              max={24}
                              value={advanceTopN}
                              onChange={(e) => setAdvanceTopN(Number(e.target.value))}
                              className="h-[36px] w-16 rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 text-center font-mono text-[12px] text-[#fcfbfc]"
                              aria-label="Top N squads"
                            />
                            <select
                              value={advanceStage}
                              onChange={(e) =>
                                setAdvanceStage(e.target.value as "SEMIS" | "FINALS")
                              }
                              className="h-[36px] rounded-[4px] border border-[#45424d] bg-[#18171d] px-2.5 font-mono text-[11px] text-[#fcfbfc]"
                            >
                              <option value="SEMIS">Semis</option>
                              <option value="FINALS">Grand Finals</option>
                            </select>
                            <button
                              type="button"
                              disabled={advancing}
                              onClick={handleAdvanceStage}
                              className="h-[36px] rounded-[4px] bg-[#fcfbfc] px-3.5 text-[12px] font-[660] text-[#18171d] disabled:opacity-50"
                            >
                              {advancing ? "Advancing..." : `Advance top ${advanceTopN}`}
                            </button>
                          </div>
                        </div>
                      )}
                      <div className="overflow-x-auto border border-[#45424d] bg-[#24232a]">
                        {activeTournament.standings.length > 0 ? (
                          <table className="w-full min-w-[480px] text-left text-[13px]">
                            <thead className="border-b border-[#45424d] bg-[#212028] font-mono text-[10px] uppercase text-[#a2a1a6]">
                              <tr>
                                <th className="px-4 py-3">#</th>
                                <th className="px-3 py-3">Squad</th>
                                <th className="px-3 py-3 text-center">M</th>
                                <th className="px-3 py-3 text-center">Booyah</th>
                                <th className="px-3 py-3 text-center">Kills</th>
                                <th className="px-4 py-3 text-right">Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#45424d]/70 font-mono tabular-nums">
                              {activeTournament.standings.map((row) => {
                                const isQ =
                                  (activeTournament.qualifyTopN ?? 0) > 0 &&
                                  row.rank <= (activeTournament.qualifyTopN ?? 0);
                                const rushHit =
                                  (activeTournament.rushTargetPts ?? 0) > 0 &&
                                  row.totalPts >= (activeTournament.rushTargetPts ?? 0);
                                return (
                                  <tr key={row.teamId}>
                                    <td className="px-4 py-3 text-[#fcdfd2]">{row.rank}</td>
                                    <td className="px-3 py-3 font-sans font-[600] text-[#fcfbfc]">
                                      {row.teamName}{" "}
                                      <span className="font-mono text-[10px] font-normal text-[#a2a1a6]">
                                        [{row.teamTag}]
                                      </span>
                                      {isQ && (
                                        <span className="ml-2 bg-[#fcdfd2] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#18171d]">
                                          Q
                                        </span>
                                      )}
                                      {rushHit && (
                                        <span className="ml-1.5 border border-[#fc6d26] px-1.5 py-0.5 font-mono text-[9px] text-[#fcdfd2]">
                                          RUSH
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-3 py-3 text-center text-[#a2a1a6]">
                                      {row.matchesPlayed}
                                    </td>
                                    <td className="px-3 py-3 text-center text-[#fc6d26]">
                                      {row.booyahs}
                                    </td>
                                    <td className="px-3 py-3 text-center text-[#a2a1a6]">
                                      {row.killPts}
                                    </td>
                                    <td className="px-4 py-3 text-right text-[16px] font-medium text-[#fcfbfc]">
                                      {row.totalPts}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        ) : (
                          <p className="p-10 text-center text-[13px] text-[#a2a1a6]">
                            No matches scored yet.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SUB: ROOM & NOTICE */}
                  {liveSub === "ROOM" && (
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="space-y-3 border border-[#45424d] bg-[#24232a] p-5">
                        <h3 className="flex items-center gap-2 text-[18px] font-[660]">
                          <KeyRound className="h-4 w-4 text-[#fc6d26]" />
                          Room ID &amp; password
                        </h3>
                        <input
                          type="text"
                          value={roomId}
                          onChange={(e) => setRoomId(e.target.value)}
                          placeholder="Room ID"
                          className={`${inputCls} font-mono`}
                        />
                        <input
                          type="text"
                          value={roomPass}
                          onChange={(e) => setRoomPass(e.target.value)}
                          placeholder="Room Password"
                          className={`${inputCls} font-mono`}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveRoom(true)}
                            className="h-[42px] rounded-[4px] bg-[#fcfbfc] text-[13px] font-[660] text-[#18171d]"
                          >
                            Release
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveRoom(false)}
                            className="h-[42px] rounded-[4px] border border-[#45424d] text-[13px] font-[600] text-[#fcfbfc]"
                          >
                            Lock
                          </button>
                        </div>
                        <p className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                          Status: {roomReleased ? "VISIBLE TO SQUADS" : "LOCKED (STAFF ONLY)"}
                        </p>
                      </div>

                      <form
                        onSubmit={handleSendAnnouncement}
                        className="space-y-3 border border-[#45424d] bg-[#24232a] p-5"
                      >
                        <h3 className="flex items-center gap-2 text-[18px] font-[660]">
                          <Megaphone className="h-4 w-4 text-[#fc6d26]" />
                          Live announcement
                        </h3>
                        <input
                          type="text"
                          maxLength={180}
                          value={announcementText}
                          onChange={(e) => setAnnouncementText(e.target.value)}
                          placeholder="e.g. Match 4 starts in 5 minutes"
                          className={inputCls}
                        />
                        <button
                          type="submit"
                          disabled={!announcementText.trim()}
                          className="h-[42px] w-full rounded-[4px] bg-[#fcfbfc] text-[13px] font-[660] text-[#18171d] disabled:opacity-40"
                        >
                          Push to Live Feed
                        </button>
                      </form>
                    </div>
                  )}

                  {/* SUB: HOST COMMS */}
                  {liveSub === "COMMS" && (
                    <div className="grid gap-5 lg:grid-cols-2">
                      <VoiceRoomPanel
                        roomSlug={activeTournament.slug}
                        scope="admin"
                        title="Staff / Caster Backstage"
                        subtitle="Private observer, director & caster voice room."
                      />
                      <MatchHostChat slug={activeTournament.slug} />
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ============ SECTION 2: TOURNAMENTS ============ */}
          {section === "TOURNAMENTS" && data && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[22px] font-[660] tracking-[-0.02em] text-[#fcfbfc]">
                    Tournaments
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#a2a1a6]">
                    {data.tournaments.length} total events.
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={openNewTournament}
                    className="btn-primary-inverse !h-[42px] w-full !px-5 !text-[13px] sm:w-auto"
                  >
                    <Plus className="h-4 w-4" /> New Tournament
                  </button>
                )}
              </div>

              {data.tournaments.length > 0 ? (
                <div className="space-y-3">
                  {data.tournaments.map((t) => {
                    const teamsInTrn = data.teams.filter((tm) =>
                      t.registeredTeamIds.includes(tm.id)
                    );
                    return (
                      <div key={t.id} className="border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase">
                              <span className="bg-[#3a3a3f] px-2 py-0.5 text-[#fcfbfc]">
                                {t.tier}
                              </span>
                              <span className="border border-[#45424d] px-2 py-0.5 text-[#fcdfd2]">
                                {t.format}
                              </span>
                              <span className="border border-[#45424d] px-2 py-0.5 text-[#a2a1a6]">
                                {t.maps.join(" · ")}
                              </span>
                            </div>
                            <h3 className="mt-2 text-[19px] font-[660] text-[#fcfbfc]">
                              {t.title}
                            </h3>
                            <p className="mt-1 font-mono text-[11px] text-[#a2a1a6]">
                              {t.registeredTeamIds.length}/{t.maxSlots} squads ·{" "}
                              {t.entryFeeInr === 0 ? "Free" : formatInr(t.entryFeeInr)} · Prize{" "}
                              {formatInr(t.prizePoolInr)}
                            </p>
                          </div>

                          <select
                            value={t.status}
                            aria-label={`Status for ${t.title}`}
                            onChange={(e) =>
                              handleQuickTournamentStatus(
                                t.slug,
                                e.target.value as TournamentStatus
                              )
                            }
                            className="h-[34px] w-fit rounded-[4px] border border-[#45424d] bg-[#18171d] px-2.5 font-mono text-[11px] text-[#fcfbfc]"
                          >
                            <option value="DRAFT">DRAFT</option>
                            <option value="OPEN">OPEN</option>
                            <option value="LIVE">LIVE</option>
                            <option value="COMPLETED">COMPLETED</option>
                            <option value="CANCELLED">CANCELLED</option>
                          </select>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#45424d]/70 pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              hydrateTournament(t);
                              setSection("LIVE");
                              setLiveSub("SCORING");
                            }}
                            className="h-[34px] rounded-[4px] bg-[#fcfbfc] px-3.5 text-[12px] font-[660] text-[#18171d]"
                          >
                            Score Desk
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTrnId(expandedTrnId === t.id ? null : t.id)
                            }
                            className="inline-flex h-[34px] items-center gap-1 rounded-[4px] border border-[#45424d] px-3 text-[12px] text-[#fcfbfc]"
                          >
                            <Users className="h-3.5 w-3.5" /> {teamsInTrn.length}
                          </button>
                          <Link
                            href={`/tournaments/${encodeURIComponent(t.slug)}`}
                            className="inline-flex h-[34px] items-center rounded-[4px] border border-[#45424d] px-3 text-[12px] text-[#fcfbfc]"
                          >
                            Open
                          </Link>

                          {isAdmin &&
                            (confirmDeleteTrnSlug === t.slug ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTournament(t.slug, t.title)}
                                  className="h-[34px] rounded-[4px] bg-[#fcfbfc] px-3 text-[12px] font-[660] text-[#18171d]"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteTrnSlug(null)}
                                  className="h-[34px] rounded-[4px] border border-[#45424d] px-2.5 text-[12px] text-[#a2a1a6]"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditTournament(t)}
                                  aria-label={`Edit ${t.title}`}
                                  className="inline-flex h-[34px] items-center rounded-[4px] border border-[#45424d] px-2.5 text-[#a2a1a6] hover:text-[#fcfbfc]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteTrnSlug(t.slug)}
                                  aria-label={`Delete ${t.title}`}
                                  className="ml-auto inline-flex h-[34px] items-center rounded-[4px] border border-[#45424d] px-2.5 text-[#a2a1a6] hover:border-[#e53c97] hover:text-[#fcdfd2]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ))}
                        </div>

                        {expandedTrnId === t.id && (
                          <div className="mt-3 grid gap-2 border-t border-[#45424d] pt-3 sm:grid-cols-2 lg:grid-cols-3">
                            {teamsInTrn.length > 0 ? (
                              teamsInTrn.map((tm, idx) => (
                                <div
                                  key={tm.id}
                                  className="border border-[#45424d] bg-[#18171d] px-3 py-2 text-[12px]"
                                >
                                  <p className="font-[660] text-[#fcfbfc]">
                                    #{idx + 1} {tm.name}{" "}
                                    <span className="font-mono text-[#a2a1a6]">[{tm.tag}]</span>
                                  </p>
                                  <p className="font-mono text-[10px] text-[#a2a1a6]">
                                    {tm.members.length} members · {tm.region}
                                  </p>
                                </div>
                              ))
                            ) : (
                              <p className="text-[12px] text-[#a2a1a6]">No squads yet.</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="border border-[#45424d] bg-[#24232a] p-12 text-center text-[14px] text-[#a2a1a6]">
                  No tournaments yet. Click New Tournament to create one.
                </div>
              )}
            </div>
          )}

          {/* ============ SECTION 3: SCRIMS & CHAMPION RUSH ============ */}
          {section === "LOBBIES" && data && (
            <AdminLobbiesManager
              lobbies={data.scrimSlots ?? []}
              isAdmin={isAdmin}
              onReload={() => loadOverview()}
            />
          )}

          {/* ============ SECTION 4: OBS OVERLAYS ============ */}
          {section === "OVERLAYS" && data && (
            <AdminOverlayStudio
              tournaments={data.tournaments}
              selectedSlug={selectedSlug}
              onSelectSlug={handleSelectTournament}
            />
          )}

          {/* ============ SECTION 5: PEOPLE & LOGS ============ */}
          {section === "MANAGE" && data && (
            <div className="space-y-5">
              <div>
                <h2 className="text-[22px] font-[660] tracking-[-0.02em] text-[#fcfbfc]">
                  People &amp; Logs
                </h2>
                <p className="mt-0.5 text-[13px] text-[#a2a1a6]">
                  Manage players, voice rooms, POV reviews, and audit trail.
                </p>
              </div>

              <div className="flex flex-nowrap gap-1 overflow-x-auto border-b border-[#45424d]">
                {(
                  [
                    { key: "PLAYERS", label: `Players (${data.metrics.totalPlayers})` },
                    { key: "VOICE", label: `Voice (${customVoiceChannels.length})` },
                    { key: "POV", label: `POV (${data.povSubmissions?.length ?? 0})` },
                    { key: "REPORTS", label: `Reports (${openDisputesCount})` },
                    { key: "NEWS", label: `News (${data.newsPosts?.length ?? 0})` },
                    { key: "CAFE", label: "Cafe Photos" },
                    { key: "AUDIT", label: "Audit Log" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setManageSub(st.key)}
                    className={`relative shrink-0 whitespace-nowrap px-4 py-3 font-mono text-[11px] uppercase tracking-wider transition ${
                      manageSub === st.key
                        ? "text-[#fcfbfc]"
                        : "text-[#a2a1a6] hover:text-[#fcfbfc]"
                    }`}
                  >
                    {st.label}
                    {manageSub === st.key && (
                      <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#7225ba]" />
                    )}
                  </button>
                ))}
              </div>

              {/* Players */}
              {manageSub === "PLAYERS" &&
                (!isAdmin ? (
                  <p className="border border-[#45424d] bg-[#24232a] p-6 text-[13px] text-[#a2a1a6]">
                    Admin role required to manage players.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-3 border border-[#45424d] bg-[#24232a] p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
                        {(["ALL", "VERIFIED", "PENDING", "BANNED"] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setPlayerFilter(st)}
                            className={`h-[34px] shrink-0 rounded-[4px] px-3 text-[12px] font-[600] ${
                              playerFilter === st
                                ? "bg-[#fcfbfc] text-[#18171d]"
                                : "border border-[#45424d] text-[#a2a1a6]"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <div className="relative w-full sm:w-60">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a2a1a6]" />
                        <input
                          type="text"
                          value={playerQuery}
                          onChange={(e) => setPlayerQuery(e.target.value)}
                          placeholder="Search IGN or UID..."
                          className="h-[36px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] pl-8 pr-3 text-[12px] text-[#fcfbfc]"
                        />
                      </div>
                    </div>

                    {/* Mobile Player Cards (<md) */}
                    <div className="space-y-2.5 md:hidden">
                      {filteredPlayers.map((p) => (
                        <div
                          key={p.id}
                          className="space-y-3 border border-[#45424d] bg-[#24232a] p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-[15px] font-[660] text-[#fcfbfc]">
                                {p.ign}
                              </p>
                              <p className="font-mono text-[11px] text-[#a2a1a6]">
                                UID {p.ffUid} · {p.role}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-[10px] uppercase text-[#fcdfd2]">
                              {p.banned ? "BANNED" : p.verified ? "VERIFIED" : "PENDING"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handlePlayerPatch(p.id, { verified: !p.verified })}
                              className="inline-flex h-[32px] items-center gap-1 rounded-[4px] border border-[#45424d] px-3 font-mono text-[10px] uppercase text-[#fcfbfc]"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {p.verified ? "Unverify" : "Verify"}
                            </button>
                            {p.role !== "SUPER_ADMIN" &&
                              (p.banned ? (
                                <button
                                  type="button"
                                  onClick={() => handlePlayerPatch(p.id, { banned: false })}
                                  className="h-[32px] rounded-[4px] bg-[#fcfbfc] px-3 font-mono text-[10px] font-[660] uppercase text-[#18171d]"
                                >
                                  Unban
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handlePlayerPatch(p.id, { banned: true })}
                                  className="inline-flex h-[32px] items-center gap-1 rounded-[4px] border border-[#e53c97]/70 px-3 font-mono text-[10px] uppercase text-[#fcdfd2]"
                                >
                                  <Ban className="h-3 w-3" /> Ban
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Player Table (md+) */}
                    <div className="hidden overflow-x-auto border border-[#45424d] bg-[#24232a] md:block">
                      <table className="w-full text-left text-[12px]">
                        <thead className="border-b border-[#45424d] bg-[#212028] font-mono text-[10px] uppercase text-[#a2a1a6]">
                          <tr>
                            <th className="px-4 py-3">IGN</th>
                            <th className="px-4 py-3">FF UID</th>
                            <th className="px-4 py-3">Role</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#45424d]/70">
                          {filteredPlayers.map((p) => (
                            <tr key={p.id}>
                              <td className="px-4 py-3 font-[600] text-[#fcfbfc]">{p.ign}</td>
                              <td className="px-4 py-3 font-mono text-[#f7f7f5]">{p.ffUid}</td>
                              <td className="px-4 py-3">
                                {(isSuperAdmin ||
                                  (isAdmin && p.role !== "ADMIN" && p.role !== "SUPER_ADMIN")) &&
                                p.role !== "SUPER_ADMIN" ? (
                                  <select
                                    value={p.role}
                                    onChange={(e) =>
                                      handlePlayerPatch(p.id, { role: e.target.value as UserRole })
                                    }
                                    className="h-[30px] rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 font-mono text-[11px] text-[#fcfbfc]"
                                  >
                                    <option value="PLAYER">Player</option>
                                    <option value="CAPTAIN">Captain</option>
                                    <option value="SCORER">Lobby Host</option>
                                    {isSuperAdmin && <option value="ADMIN">Admin</option>}
                                  </select>
                                ) : (
                                  <span className="font-mono text-[#a2a1a6]">
                                    {p.role === "SCORER" ? "Lobby Host" : p.role}
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]">
                                {p.banned ? (
                                  <span className="text-[#fc6d26]">BANNED</span>
                                ) : p.verified ? (
                                  <span className="text-[#fcdfd2]">VERIFIED</span>
                                ) : (
                                  <span className="text-[#a2a1a6]">PENDING</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {banTargetId === p.id ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={banReason}
                                      onChange={(e) => setBanReason(e.target.value)}
                                      placeholder="Reason"
                                      className="h-[30px] w-36 rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 text-[11px]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePlayerPatch(p.id, {
                                          banned: true,
                                          banReason: banReason.trim() || undefined,
                                        })
                                      }
                                      className="h-[30px] rounded-[4px] bg-[#fcfbfc] px-2.5 font-mono text-[10px] font-[660] uppercase text-[#18171d]"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setBanTargetId(null)}
                                      className="h-[30px] rounded-[4px] border border-[#45424d] px-2 font-mono text-[10px] uppercase text-[#a2a1a6]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePlayerPatch(p.id, { verified: !p.verified })
                                      }
                                      className="h-[30px] rounded-[4px] border border-[#45424d] px-2.5 font-mono text-[10px] uppercase text-[#fcfbfc]"
                                    >
                                      {p.verified ? "Unverify" : "Verify"}
                                    </button>
                                    {p.role !== "SUPER_ADMIN" &&
                                      (p.banned ? (
                                        <button
                                          type="button"
                                          onClick={() => handlePlayerPatch(p.id, { banned: false })}
                                          className="h-[30px] rounded-[4px] bg-[#fcfbfc] px-2.5 font-mono text-[10px] font-[660] uppercase text-[#18171d]"
                                        >
                                          Unban
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setBanTargetId(p.id);
                                            setBanReason("");
                                          }}
                                          className="h-[30px] rounded-[4px] border border-[#e53c97]/70 px-2.5 font-mono text-[10px] uppercase text-[#fcdfd2]"
                                        >
                                          Ban
                                        </button>
                                      ))}
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

              {/* Voice Moderation */}
              {manageSub === "VOICE" && (
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
                    <p className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                      System Channels ({systemVoiceChannels.length})
                    </p>
                    <div className="mt-3 space-y-2">
                      {systemVoiceChannels.map((ch) => (
                        <div
                          key={ch.id}
                          className="flex items-center justify-between border border-[#45424d] bg-[#18171d] px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2">
                            {ch.kind === "TEXT" ? (
                              <Hash className="h-3.5 w-3.5 text-[#a2a1a6]" />
                            ) : (
                              <Mic className="h-3.5 w-3.5 text-[#fc6d26]" />
                            )}
                            <span className="text-[13px] font-[600]">{ch.name}</span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#a2a1a6]">
                            <Lock className="h-3 w-3" /> Locked
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
                    <p className="font-mono text-[10px] uppercase text-[#fcdfd2]">
                      Player Rooms ({customVoiceChannels.length})
                    </p>
                    <div className="mt-3 space-y-2">
                      {customVoiceChannels.length > 0 ? (
                        customVoiceChannels.map((ch) => (
                          <div
                            key={ch.id}
                            className="flex flex-wrap items-center justify-between gap-2 border border-[#45424d] bg-[#18171d] px-3.5 py-2.5"
                          >
                            <div>
                              <p className="text-[13px] font-[600]">{ch.name}</p>
                              <p className="font-mono text-[10px] text-[#a2a1a6]">
                                {ch.preset} · by {ch.ownerIgn}
                              </p>
                            </div>
                            {isAdmin &&
                              (confirmDeleteVoiceId === ch.id ? (
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteVoiceChannel(ch.id, ch.name)}
                                    className="h-[30px] rounded-[4px] bg-[#fcfbfc] px-2.5 text-[11px] font-[660] text-[#18171d]"
                                  >
                                    Close
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteVoiceId(null)}
                                    className="h-[30px] rounded-[4px] border border-[#45424d] px-2 text-[11px] text-[#a2a1a6]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteVoiceId(ch.id)}
                                  className="h-[30px] rounded-[4px] border border-[#45424d] px-2.5 text-[11px] text-[#a2a1a6]"
                                >
                                  Close
                                </button>
                              ))}
                          </div>
                        ))
                      ) : (
                        <p className="py-6 text-center text-[13px] text-[#a2a1a6]">
                          No player rooms active right now.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* POV Reviews */}
              {manageSub === "POV" && (
                <div className="space-y-4">
                  <div className="flex flex-nowrap gap-1.5 overflow-x-auto border border-[#45424d] bg-[#24232a] p-3">
                    {(["ALL", "PENDING", "VERIFIED", "FLAGGED"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setPovFilter(st)}
                        className={`h-[34px] shrink-0 rounded-[4px] px-3 text-[12px] font-[600] ${
                          povFilter === st
                            ? "bg-[#fcfbfc] text-[#18171d]"
                            : "border border-[#45424d] text-[#a2a1a6]"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="border border-[#45424d] bg-[#24232a]">
                    {filteredPov.length > 0 ? (
                      <div className="divide-y divide-[#45424d]/70">
                        {filteredPov.map((p) => (
                          <div
                            key={p.id}
                            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="text-[14px] font-[660]">
                                {p.teamName}{" "}
                                <span className="font-mono text-[11px] font-normal text-[#a2a1a6]">
                                  M{p.matchNumber} · {p.submittedByIgn}
                                </span>
                              </p>
                              {p.videoUrl.startsWith("https://") && (
                                <a
                                  href={p.videoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-block font-mono text-[11px] text-[#fcdfd2] underline"
                                >
                                  Open video ↗
                                </a>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                                {p.status}
                              </span>
                              <button
                                type="button"
                                onClick={() => handlePovAction(p.tournamentSlug, p.id, "VERIFIED")}
                                className="h-[32px] rounded-[4px] bg-[#fcfbfc] px-3 font-mono text-[10px] font-[660] uppercase text-[#18171d]"
                              >
                                Verify
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePovAction(p.tournamentSlug, p.id, "FLAGGED")}
                                className="h-[32px] rounded-[4px] border border-[#e53c97]/70 px-3 font-mono text-[10px] uppercase text-[#fcdfd2]"
                              >
                                Flag
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="p-10 text-center text-[13px] text-[#a2a1a6]">
                        No POV submissions to review.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Reports / Disputes */}
              {manageSub === "REPORTS" && (
                <div className="space-y-4">
                  <div className="flex flex-nowrap gap-1.5 overflow-x-auto border border-[#45424d] bg-[#24232a] p-3">
                    {(["ALL", "OPEN", "REVIEWED", "RESOLVED", "DISMISSED"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setDisputeFilter(st)}
                        className={`h-[34px] shrink-0 rounded-[4px] px-3 text-[12px] font-[600] ${
                          disputeFilter === st
                            ? "bg-[#fcfbfc] text-[#18171d]"
                            : "border border-[#45424d] text-[#a2a1a6]"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="border border-[#45424d] bg-[#24232a]">
                    {filteredDisputes.length > 0 ? (
                      <div className="divide-y divide-[#45424d]/70">
                        {filteredDisputes.map((d) => (
                          <div key={d.id} className="space-y-2 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[10px] uppercase text-[#fcdfd2]">
                                [ {d.type} · {d.eventName} · by {d.reporterIgn} ]
                              </span>
                              <span className="font-mono text-[10px] uppercase text-[#a2a1a6]">
                                {d.status}
                              </span>
                            </div>
                            <p className="text-[14px] font-[660] text-[#fcfbfc]">{d.subject}</p>
                            <p className="text-[12px] text-[#a2a1a6]">{d.details}</p>
                            {d.reportedIgn && (
                              <p className="font-mono text-[11px] text-[#fcdfd2]">
                                Reported: {d.reportedIgn}
                              </p>
                            )}
                            {d.proofUrl && d.proofUrl.startsWith("https://") && (
                              <a
                                href={d.proofUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block font-mono text-[11px] text-[#fcdfd2] underline"
                              >
                                View proof ↗
                              </a>
                            )}
                            <div className="flex flex-wrap gap-2 pt-1">
                              {(["REVIEWED", "RESOLVED", "DISMISSED"] as const).map((next) => (
                                <button
                                  key={next}
                                  type="button"
                                  onClick={() => handleDisputeAction(d.id, next)}
                                  className={`h-[30px] rounded-[4px] px-3 font-mono text-[10px] uppercase ${
                                    next === "RESOLVED"
                                      ? "bg-[#fcfbfc] font-[660] text-[#18171d]"
                                      : "border border-[#45424d] text-[#fcfbfc]"
                                  }`}
                                >
                                  {next}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="p-10 text-center text-[13px] text-[#a2a1a6]">
                        No player reports right now.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* News & Cafe Posts */}
              {manageSub === "NEWS" && (
                <AdminNewsManager
                  posts={data.newsPosts ?? []}
                  isAdmin={isAdmin}
                  onReload={() => loadOverview()}
                />
              )}

              {/* Real Cafe Photos */}
              {manageSub === "CAFE" && (
                <AdminCafePhotos
                  initial={data.cafePhotos ?? {}}
                  isAdmin={isAdmin}
                  onReload={() => loadOverview()}
                />
              )}

              {/* Audit Log */}
              {manageSub === "AUDIT" && (
                <div className="space-y-4">
                  <div className="relative sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a2a1a6]" />
                    <input
                      type="text"
                      value={auditQuery}
                      onChange={(e) => setAuditQuery(e.target.value)}
                      placeholder="Filter audit log..."
                      className="h-[40px] w-full rounded-[4px] border border-[#45424d] bg-[#24232a] pl-8 pr-3 text-[12px] text-[#fcfbfc]"
                    />
                  </div>
                  <div className="border border-[#45424d] bg-[#24232a]">
                    {filteredAudit.length > 0 ? (
                      <ul className="divide-y divide-[#45424d]/70">
                        {filteredAudit.map((log) => (
                          <li key={log.id} className="space-y-1 px-4 py-3 text-[12px]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="border border-[#45424d] bg-[#18171d] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#fcdfd2]">
                                {log.action}
                              </span>
                              <span className="font-mono text-[10px] text-[#a2a1a6]">
                                {new Date(log.timestamp).toLocaleString("en-IN")}
                              </span>
                            </div>
                            <p className="text-[#fcfbfc]">{log.summary}</p>
                            <p className="font-mono text-[10px] text-[#a2a1a6]">
                              by {log.actorIgn} ({log.actorRole})
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="p-10 text-center text-[13px] text-[#a2a1a6]">
                        No matching log entries.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* CREATE / EDIT TOURNAMENT MODAL */}
      {trnModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#18171d]/85 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-[#45424d] bg-[#24232a] text-[#fcfbfc]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#45424d] bg-[#212028] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#fcdfd2]">
                  {editingTrnSlug ? "[ EDIT TOURNAMENT ]" : "[ NEW TOURNAMENT ]"}
                </p>
                <h3 className="text-[18px] font-[660]">
                  {editingTrnSlug ? "Edit tournament" : "Create tournament"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrnModalOpen(false)}
                aria-label="Close"
                className="rounded-[4px] border border-[#45424d] p-1.5 text-[#a2a1a6] hover:text-[#fcfbfc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitTournament} className="space-y-4 p-5">
              <div>
                <label className={labelCls}>Title</label>
                <input
                  required
                  value={trnForm.title}
                  onChange={(e) => setTrnForm({ ...trnForm, title: e.target.value })}
                  placeholder="e.g. DragonHex Weekend Cup"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Subtitle</label>
                <input
                  required
                  value={trnForm.subtitle}
                  onChange={(e) => setTrnForm({ ...trnForm, subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Tier</label>
                  <select
                    value={trnForm.tier}
                    onChange={(e) =>
                      setTrnForm({ ...trnForm, tier: e.target.value as Tournament["tier"] })
                    }
                    className={inputCls}
                  >
                    <option value="DAILY SCRIM">Daily Scrim</option>
                    <option value="PRO CUP">Pro Cup</option>
                    <option value="CHAMPIONSHIP">Championship</option>
                    <option value="COMMUNITY">Community</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Format</label>
                  <select
                    value={trnForm.format}
                    onChange={(e) => {
                      const format = e.target.value as TournamentFormat;
                      setTrnForm({
                        ...trnForm,
                        format,
                        maxSlots: editingTrnSlug
                          ? trnForm.maxSlots
                          : format === "SOLO"
                          ? 48
                          : format === "DUO"
                          ? 24
                          : 12,
                      });
                    }}
                    className={inputCls}
                  >
                    <option value="SQUAD">Squad</option>
                    <option value="DUO">Duo</option>
                    <option value="SOLO">Solo</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Game</label>
                  <select
                    value={trnForm.game}
                    onChange={(e) =>
                      setTrnForm({ ...trnForm, game: e.target.value as Tournament["game"] })
                    }
                    className={inputCls}
                  >
                    <option value="Free Fire MAX">FF MAX</option>
                    <option value="Free Fire">Free Fire</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelCls}>Slots</label>
                  <input
                    type="number"
                    min={4}
                    max={48}
                    value={trnForm.maxSlots}
                    onChange={(e) => setTrnForm({ ...trnForm, maxSlots: Number(e.target.value) })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Entry ₹</label>
                  <input
                    type="number"
                    min={0}
                    value={trnForm.entryFeeInr}
                    onChange={(e) =>
                      setTrnForm({ ...trnForm, entryFeeInr: Number(e.target.value) })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Prize ₹</label>
                  <input
                    type="number"
                    min={0}
                    value={trnForm.prizePoolInr}
                    onChange={(e) =>
                      setTrnForm({ ...trnForm, prizePoolInr: Number(e.target.value) })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Maps (pick 1–6)</label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {FREE_FIRE_MAPS.map((map) => {
                    const active = trnForm.maps.includes(map);
                    return (
                      <button
                        key={map}
                        type="button"
                        onClick={() => toggleTrnMap(map)}
                        className={`rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] ${
                          active
                            ? "border-[#fcfbfc] bg-[#fcfbfc] text-[#18171d]"
                            : "border-[#45424d] bg-[#18171d] text-[#a2a1a6]"
                        }`}
                      >
                        {map}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Stage</label>
                  <select
                    value={trnForm.stage}
                    onChange={(e) =>
                      setTrnForm({
                        ...trnForm,
                        stage: e.target.value as NonNullable<Tournament["stage"]>,
                      })
                    }
                    className={inputCls}
                  >
                    <option value="OPEN">Open</option>
                    <option value="GROUP_A">Group A</option>
                    <option value="GROUP_B">Group B</option>
                    <option value="GROUP_C">Group C</option>
                    <option value="SEMIS">Semis</option>
                    <option value="FINALS">Grand Finals</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Qualify Top N</label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={trnForm.qualifyTopN}
                    onChange={(e) =>
                      setTrnForm({ ...trnForm, qualifyTopN: Number(e.target.value) })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Rush Target Pts</label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={trnForm.rushTargetPts}
                    onChange={(e) =>
                      setTrnForm({ ...trnForm, rushTargetPts: Number(e.target.value) })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <AdminImagePicker
                value={trnForm.coverImage}
                onChange={(coverImage) => setTrnForm({ ...trnForm, coverImage })}
              />
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={savingTrn}
                  className="btn-primary-inverse !h-[44px] flex-1 !text-[14px]"
                >
                  {savingTrn
                    ? "Saving..."
                    : editingTrnSlug
                    ? "Save changes"
                    : "Launch tournament"}
                </button>
                <button
                  type="button"
                  onClick={() => setTrnModalOpen(false)}
                  className="btn-outline-dark !h-[44px] !px-4 !text-[14px]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
