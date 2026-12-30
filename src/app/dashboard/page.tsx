"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Flag,
  KeyRound,
  Mail,
  Mic,
  Plus,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
} from "lucide-react";
import { AvatarPicker } from "@/components/avatar-picker";
import { useAuth } from "@/components/providers";
import { VoiceRoomPanel } from "@/components/voice-room-panel";
import { apiFetch } from "@/lib/client-api";
import type { PlayerInGameRole, Team } from "@/lib/types";

const GAME_OPTIONS = [
  "Free Fire MAX",
  "Valorant",
  "BGMI",
  "CS2",
  "FC 25",
  "Tekken 8",
  "GTA V",
];

export default function DashboardPage() {
  const { user, loading, refreshUser, pushToast } = useAuth();
  const [tab, setTab] = useState<"OVERVIEW" | "PROFILE" | "SECURITY">("OVERVIEW");
  const [teams, setTeams] = useState<Team[]>([]);

  // Create squad state
  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [teamRegion, setTeamRegion] = useState("");
  const [membersText, setMembersText] = useState("");

  // Email verify resend
  const [resendBusy, setResendBusy] = useState(false);

  // Full editable profile state
  const [avatarUrl, setAvatarUrl] = useState("");
  const [fullName, setFullName] = useState("");
  const [ign, setIgn] = useState("");
  const [ffUid, setFfUid] = useState("");
  const [inGameRole, setInGameRole] = useState<PlayerInGameRole>("FLEX");
  const [device, setDevice] = useState("");
  const [guildName, setGuildName] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [instagram, setInstagram] = useState("");
  const [youtube, setYoutube] = useState("");
  const [favoriteGames, setFavoriteGames] = useState<string[]>([]);
  const [lft, setLft] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Account Security state
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  const [newPhone, setNewPhone] = useState("");
  const [phonePassword, setPhonePassword] = useState("");
  const [phoneBusy, setPhoneBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passBusy, setPassBusy] = useState(false);

  const loadTeams = async () => {
    const res = await apiFetch<{ teams: Team[] }>("/api/teams?mine=true");
    if (res.ok) setTeams(res.data.teams);
  };

  useEffect(() => {
    if (!user) return;
    setAvatarUrl(user.avatarUrl || "");
    setFullName(user.fullName || "");
    setIgn(user.ign || "");
    setFfUid(user.ffUid || "");
    setInGameRole(user.inGameRole);
    setDevice(user.device || "");
    setGuildName(user.guildName || "");
    setCity(user.city || "");
    setBio(user.bio || "");
    setInstagram(user.instagram || "");
    setYoutube(user.youtube || "");
    setFavoriteGames(user.favoriteGames || []);
    setLft(user.lookingForTeam);
    setNewEmail(user.email || "");
    setNewPhone(user.phone || "");
    loadTeams();
  }, [user]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1170px] px-4 py-20 text-[15px] text-[#9aa0b4] sm:px-6">
        Loading dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-[#ff6a00]" />
        <h1 className="type-h2 mt-4 text-[#f4f5f8]">Sign in required</h1>
        <p className="mt-3 text-[15px] text-[#9aa0b4]">
          Sign in to customize your profile, manage squads, and join voice rooms.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  const toggleGame = (game: string) => {
    setFavoriteGames((prev) =>
      prev.includes(game) ? prev.filter((g) => g !== game) : [...prev, game].slice(0, 8)
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUid = ffUid.replace(/\D/g, "");
    if (cleanUid.length < 7 || cleanUid.length > 14) {
      pushToast({ tone: "error", title: "Invalid Free Fire UID", detail: "Enter 7 to 14 digits." });
      return;
    }
    setSavingProfile(true);
    const res = await apiFetch("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify({
        avatarUrl,
        fullName: fullName.trim() || undefined,
        ign: ign.trim(),
        ffUid: cleanUid,
        inGameRole,
        device: device.trim(),
        guildName: guildName.trim(),
        city: city.trim(),
        bio: bio.trim(),
        instagram: instagram.trim(),
        youtube: youtube.trim(),
        favoriteGames,
        lookingForTeam: lft,
      }),
    });
    setSavingProfile(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Update failed", detail: res.data.error });
      return;
    }
    await refreshUser();
    pushToast({ tone: "success", title: "Profile saved" });
  };

  const handleSecurity = async (
    payload: Record<string, string>,
    setBusy: (b: boolean) => void,
    onDone?: () => void
  ) => {
    setBusy(true);
    const res = await apiFetch<{ message?: string }>("/api/auth/security", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Update failed", detail: res.data.error });
      return;
    }
    await refreshUser();
    onDone?.();
    pushToast({ tone: "success", title: res.data.message || "Updated" });
  };

  const handleResendVerification = async () => {
    setResendBusy(true);
    try {
      const res = await apiFetch<{ message?: string }>("/api/auth/resend-verification", {
        method: "POST",
      });
      if (!res.ok) {
        pushToast({ tone: "error", title: "Could not send link", detail: res.data.error });
        return;
      }
      pushToast({ tone: "success", title: "Verification email sent" });
    } finally {
      setResendBusy(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const extraMembers = membersText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4)
      .map((line) => {
        const [mIgn, mUid, mRole] = line.split(":").map((s) => s.trim());
        return {
          ign: mIgn || "PLAYER",
          ffUid: (mUid || "").replace(/\D/g, ""),
          inGameRole: (["RUSHER", "IGL", "SNIPER", "SUPPORT", "FLEX"].includes(mRole)
            ? mRole
            : "FLEX") as PlayerInGameRole,
          isSubstitute: false,
        };
      });

    const res = await apiFetch("/api/teams", {
      method: "POST",
      body: JSON.stringify({
        name: teamName,
        tag: teamTag,
        region: teamRegion || city || "India",
        logoAccent: "#7759c2",
        members: [
          {
            ign: user.ign,
            ffUid: user.ffUid,
            inGameRole: user.inGameRole,
            isSubstitute: false,
          },
          ...extraMembers,
        ],
      }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not create squad", detail: res.data.error });
      return;
    }
    setTeamName("");
    setTeamTag("");
    setTeamRegion("");
    setMembersText("");
    pushToast({ tone: "success", title: "Squad created" });
    loadTeams();
  };

  return (
    <div className="bg-[#0c0d14] text-[#f4f5f8]">
      {/* Header with Avatar */}
      <section className="border-b border-white/12 py-12">
        <div className="mx-auto flex max-w-[1170px] flex-wrap items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden border border-white/25 bg-gradient-to-r from-[#ff2a1f] to-[#ff6a00] text-white sm:h-20 sm:w-20">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.ign} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-mono text-[22px] font-medium">
                  {user.ign.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div>
              <p className="type-eyebrow-sm text-[#9aa0b4]">
                [ {user.role === "SCORER" ? "LOBBY HOST" : user.role} · {user.inGameRole} ]
              </p>
              <h1 className="type-h2 mt-1 flex items-center gap-2 text-[#f4f5f8]">
                {user.ign}
                {user.verified && <CheckCircle2 className="h-6 w-6 text-[#38bdf8]" />}
              </h1>
              <p className="mt-1 font-mono text-[12px] text-[#9aa0b4]">
                UID {user.ffUid}
                {user.guildName ? ` · ${user.guildName}` : ""}
                {user.city ? ` · ${user.city}` : ""}
              </p>
            </div>
          </div>
          <Link href="/tournaments" className="btn-primary">
            Browse events
          </Link>
        </div>

        {/* Clean 3-tab strip */}
        <div className="mx-auto mt-8 flex max-w-[1170px] gap-1 overflow-x-auto px-4 sm:px-6">
          {(
            [
              { key: "OVERVIEW", label: "Overview", icon: Trophy },
              { key: "PROFILE", label: "Edit Profile", icon: UserCog },
              { key: "SECURITY", label: "Email & Password", icon: KeyRound },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex h-[42px] shrink-0 items-center gap-2 rounded-t-[6px] px-4 text-[14px] font-[600] transition ${
                  tab === item.key
                    ? "bg-gradient-to-r from-[#ff2a1f] to-[#ff6a00] text-white"
                    : "bg-[#141622] text-[#9aa0b4] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" /> {item.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="mx-auto max-w-[1170px] space-y-8 px-4 py-10 sm:px-6">
        {user.emailVerified === false && user.authProvider !== "GOOGLE" && (
          <div className="flex flex-wrap items-center justify-between gap-4 border border-white/12 border-l-4 border-l-[#fc6d26] bg-[#141622] px-5 py-4">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#ff6a00]" />
              <p className="text-[14px] text-[#f4f5f8]">
                Verify <span className="font-mono text-[13px]">{user.maskedEmail}</span> to enable password recovery.
              </p>
            </div>
            <button
              type="button"
              disabled={resendBusy}
              onClick={handleResendVerification}
              className="btn-outline !h-[38px] !text-[13px] disabled:opacity-50"
            >
              {resendBusy ? "Sending..." : "Resend link"}
            </button>
          </div>
        )}

        {user.needsProfileSetup === true && tab === "OVERVIEW" && (
          <div className="flex flex-wrap items-center justify-between gap-4 border border-white/25 bg-[#0c0d14] p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 text-[#38bdf8]" />
              <div>
                <p className="text-[15px] font-[660]">Finish setting up your profile</p>
                <p className="text-[13px] text-[#9aa0b4]">Add your real Free Fire IGN, UID, and photo.</p>
              </div>
            </div>
            <button type="button" onClick={() => setTab("PROFILE")} className="btn-primary !h-[40px] !text-[13px]">
              Edit profile
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {tab === "OVERVIEW" && (
          <div className="space-y-8">
            <div className="grid grid-cols-3 gap-px border border-white/12 bg-white/10">
              {[
                { label: "[ MATCHES ]", value: user.stats.matchesPlayed },
                { label: "[ KILLS ]", value: user.stats.kills },
                { label: "[ BOOYAHS ]", value: user.stats.booyahs },
              ].map((s) => (
                <div key={s.label} className="bg-[#0c0d14] p-4 sm:p-6">
                  <p className="font-mono text-[10px] uppercase text-[#9aa0b4]">{s.label}</p>
                  <p className="type-stat-mono mt-1.5 !text-[24px] text-[#f4f5f8] sm:!text-[36px]">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="border border-white/12 bg-[#0c0d14] p-6">
                  <h2 className="type-h4 flex items-center gap-2 text-[#f4f5f8]">
                    <Users className="h-5 w-5 text-[#ff6a00]" /> My squads ({teams.length})
                  </h2>
                  <div className="mt-5 space-y-3">
                    {teams.map((tm) => (
                      <div key={tm.id} className="border border-white/12 bg-[#141622] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="h-7 w-1" style={{ backgroundColor: tm.logoAccent }} />
                            <div>
                              <p className="font-[660] text-[#f4f5f8]">
                                {tm.name}{" "}
                                <span className="font-mono text-[12px] font-normal text-[#9aa0b4]">
                                  [{tm.tag}]
                                </span>
                              </p>
                              <p className="font-mono text-[11px] text-[#9aa0b4]">
                                {tm.region} · Code: {tm.inviteCode}
                              </p>
                            </div>
                          </div>
                          <span className="badge-pill">{tm.members.length}/5</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const url = `${window.location.origin}/join/${tm.inviteCode}`;
                              try {
                                await navigator.clipboard.writeText(url);
                                pushToast({ tone: "success", title: "Invite link copied" });
                              } catch {
                                pushToast({ tone: "info", title: url });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/25 bg-[#0c0d14] px-2.5 py-1 text-[11px] font-[600] text-[#f4f5f8]"
                          >
                            <Copy className="h-3 w-3" /> Copy invite link
                          </button>
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(
                              `Join my squad "${tm.name}" [${tm.tag}] on DragonHex: ${
                                typeof window !== "undefined" ? window.location.origin : ""
                              }/join/${tm.inviteCode}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/12 bg-[#0c0d14] px-2.5 py-1 text-[11px] font-[600] text-[#38bdf8]"
                          >
                            Share on WhatsApp ↗
                          </a>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {tm.members.map((m, i) => (
                            <span
                              key={i}
                              className="border border-white/12 bg-[#0c0d14] px-2.5 py-1 font-mono text-[11px]"
                            >
                              {m.ign} ({m.inGameRole})
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                    {teams.length === 0 && (
                      <p className="text-[14px] text-[#9aa0b4]">No squads yet. Create one below.</p>
                    )}
                  </div>

                  <form onSubmit={handleCreateTeam} className="mt-6 space-y-4 border-t border-white/10 pt-6">
                    <p className="flex items-center gap-1.5 font-mono text-[12px] uppercase text-[#9aa0b4]">
                      <Plus className="h-3.5 w-3.5 text-[#ff6a00]" /> [ CREATE SQUAD ]
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        required
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        placeholder="Squad name"
                        className="input-console !h-[42px]"
                      />
                      <input
                        required
                        maxLength={4}
                        value={teamTag}
                        onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
                        placeholder="TAG (2-4)"
                        className="input-console !h-[42px] font-mono uppercase"
                      />
                      <input
                        value={teamRegion}
                        onChange={(e) => setTeamRegion(e.target.value)}
                        placeholder="City"
                        className="input-console !h-[42px]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={membersText}
                      onChange={(e) => setMembersText(e.target.value)}
                      className="w-full rounded-[4px] border border-white/25 bg-[#12131d] px-3.5 py-2.5 font-mono text-[12px]"
                      placeholder="Optional teammates — IGN:UID:ROLE (one per line)"
                    />
                    <button type="submit" className="btn-primary !h-[42px] !text-[14px]">
                      Create squad
                    </button>
                  </form>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <VoiceRoomPanel
                  roomSlug="main-lobby"
                  scope={teams.length > 0 ? "squad" : "lobby"}
                  teamId={teams[0]?.id}
                  title={teams.length > 0 ? `Squad Voice — ${teams[0].name}` : "Lobby Voice"}
                />
                <Link href="/voice" className="btn-outline w-full">
                  <Mic className="h-4 w-4 text-[#ff6a00]" /> Open voice server
                </Link>
                <Link href="/report" className="btn-outline w-full">
                  <Flag className="h-4 w-4 text-[#ff6a00]" /> Report issue / dispute
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EDIT PROFILE */}
        {tab === "PROFILE" && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-3xl space-y-6 border border-white/12 bg-[#0c0d14] p-6 sm:p-8"
          >
            <div>
              <h2 className="type-h3 text-[#f4f5f8]">Customize your profile</h2>
              <p className="mt-1 text-[14px] text-[#9aa0b4]">
                Update your photo, name, game ID, device, games, and bio.
              </p>
            </div>

            <AvatarPicker value={avatarUrl} ign={ign || user.ign} onChange={setAvatarUrl} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Full name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className="input-console !h-[42px]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">In-game name (IGN)</label>
                <input
                  required
                  minLength={2}
                  maxLength={24}
                  value={ign}
                  onChange={(e) => setIgn(e.target.value)}
                  className="input-console !h-[42px]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Free Fire UID</label>
                <input
                  required
                  inputMode="numeric"
                  value={ffUid}
                  onChange={(e) => setFfUid(e.target.value.replace(/\D/g, "").slice(0, 14))}
                  className="input-console !h-[42px] font-mono"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Primary role</label>
                <select
                  value={inGameRole}
                  onChange={(e) => setInGameRole(e.target.value as PlayerInGameRole)}
                  className="input-console !h-[42px]"
                >
                  {(["RUSHER", "IGL", "SNIPER", "SUPPORT", "FLEX"] as PlayerInGameRole[]).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Device</label>
                <input
                  value={device}
                  onChange={(e) => setDevice(e.target.value)}
                  placeholder="e.g. iQOO 12 / iPhone 15 / PC"
                  className="input-console !h-[42px]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Guild / Clan</label>
                <input
                  value={guildName}
                  onChange={(e) => setGuildName(e.target.value)}
                  placeholder="e.g. DragonHex Elite"
                  className="input-console !h-[42px]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Cuttack"
                  className="input-console !h-[42px]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Instagram handle</label>
                <input
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@yourhandle"
                  className="input-console !h-[42px]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold">YouTube channel (optional)</label>
              <input
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                placeholder="@yourchannel or https://youtube.com/..."
                className="input-console !h-[42px]"
              />
            </div>

            <div>
              <label className="mb-2 block text-[13px] font-semibold">Games you play</label>
              <div className="flex flex-wrap gap-2">
                {GAME_OPTIONS.map((g) => {
                  const active = favoriteGames.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleGame(g)}
                      className={`rounded-[4px] border px-3 py-1.5 text-[12px] font-[600] transition ${
                        active
                          ? "border-white/25 bg-gradient-to-r from-[#ff2a1f] to-[#ff6a00] text-white"
                          : "border-white/12 bg-[#0c0d14] text-[#9aa0b4] hover:text-white"
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold">Bio</label>
              <textarea
                rows={3}
                maxLength={240}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell squads about your playstyle, K/D, or timings."
                className="w-full rounded-[4px] border border-white/25 bg-[#12131d] px-3.5 py-2.5 text-[14px]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-[14px] text-[#f4f5f8]">
              <input
                type="checkbox"
                checked={lft}
                onChange={(e) => setLft(e.target.checked)}
                className="h-4 w-4 accent-[#18171d]"
              />
              Show Looking For Team (LFT) badge publicly
            </label>

            <button type="submit" disabled={savingProfile} className="btn-primary disabled:opacity-50">
              {savingProfile ? "Saving..." : "Save profile"}
            </button>
          </form>
        )}

        {/* TAB 3: EMAIL, PHONE & PASSWORD */}
        {tab === "SECURITY" && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Change Email */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSecurity(
                  { action: "change_email", newEmail, currentPassword: emailPassword },
                  setEmailBusy,
                  () => setEmailPassword("")
                );
              }}
              className="space-y-4 border border-white/12 bg-[#0c0d14] p-6"
            >
              <h2 className="type-h4 text-[#f4f5f8]">Update email</h2>
              <p className="font-mono text-[12px] text-[#9aa0b4]">Current: {user.email || user.maskedEmail}</p>
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="New email address"
                className="input-console !h-[42px]"
              />
              {user.authProvider !== "GOOGLE" && (
                <input
                  required
                  type="password"
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="Current password"
                  className="input-console !h-[42px]"
                />
              )}
              <button type="submit" disabled={emailBusy} className="btn-primary !h-[42px] !text-[14px] disabled:opacity-50">
                {emailBusy ? "Updating..." : "Update email"}
              </button>
            </form>

            {/* Change Phone */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSecurity(
                  { action: "change_phone", newPhone, currentPassword: phonePassword },
                  setPhoneBusy,
                  () => setPhonePassword("")
                );
              }}
              className="space-y-4 border border-white/12 bg-[#0c0d14] p-6"
            >
              <h2 className="type-h4 text-[#f4f5f8]">Update phone</h2>
              <p className="font-mono text-[12px] text-[#9aa0b4]">Current: {user.phone || user.maskedPhone}</p>
              <input
                required
                inputMode="numeric"
                maxLength={10}
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="10-digit mobile number"
                className="input-console !h-[42px] font-mono"
              />
              {user.authProvider !== "GOOGLE" && (
                <input
                  required
                  type="password"
                  value={phonePassword}
                  onChange={(e) => setPhonePassword(e.target.value)}
                  placeholder="Current password"
                  className="input-console !h-[42px]"
                />
              )}
              <button type="submit" disabled={phoneBusy} className="btn-primary !h-[42px] !text-[14px] disabled:opacity-50">
                {phoneBusy ? "Updating..." : "Update phone"}
              </button>
            </form>

            {/* Change Password */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSecurity(
                  { action: "change_password", currentPassword, newPassword },
                  setPassBusy,
                  () => {
                    setCurrentPassword("");
                    setNewPassword("");
                  }
                );
              }}
              className="space-y-4 border border-white/12 bg-[#0c0d14] p-6 lg:col-span-2"
            >
              <h2 className="type-h4 text-[#f4f5f8]">
                {user.authProvider === "GOOGLE" ? "Set account password" : "Change password"}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {user.authProvider !== "GOOGLE" && (
                  <input
                    required
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="input-console !h-[42px]"
                  />
                )}
                <input
                  required
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="input-console !h-[42px]"
                />
              </div>
              <button type="submit" disabled={passBusy} className="btn-primary !h-[42px] !text-[14px] disabled:opacity-50">
                {passBusy ? "Saving..." : "Update password"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
