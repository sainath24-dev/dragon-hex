"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Mic, Plus, ShieldCheck, Trophy, Users } from "lucide-react";
import { useAuth } from "@/components/providers";
import { VoiceRoomPanel } from "@/components/voice-room-panel";
import { apiFetch } from "@/lib/client-api";
import type { Team } from "@/lib/types";

export default function DashboardPage() {
  const { user, loading, refreshUser, pushToast } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);

  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [teamRegion, setTeamRegion] = useState("");
  const [membersText, setMembersText] = useState("");
  const [lft, setLft] = useState(false);

  const loadTeams = async () => {
    const res = await apiFetch<{ teams: Team[] }>("/api/teams?mine=true");
    if (res.ok) setTeams(res.data.teams);
  };

  useEffect(() => {
    if (!user) return;
    setLft(user.lookingForTeam);
    loadTeams();
  }, [user]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1170px] px-4 py-20 text-[15px] text-[#74717a] sm:px-6">
        Loading dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-[#fc6d26]" />
        <h1 className="type-h2 mt-4 text-[#18171d]">Sign in required</h1>
        <p className="mt-3 text-[15px] text-[#74717a]">
          Sign in to manage your squads, check room IDs, and join voice chat.
        </p>
        <Link href="/login" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify({ lookingForTeam: lft }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Update failed", detail: res.data.error });
      return;
    }
    await refreshUser();
    pushToast({ tone: "success", title: "Profile updated" });
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const extraMembers = membersText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4)
      .map((line) => {
        const [ign, ffUid, role] = line.split(":").map((s) => s.trim());
        return {
          ign: ign || "PLAYER",
          ffUid: (ffUid || "").replace(/\D/g, ""),
          inGameRole: (["RUSHER", "IGL", "SNIPER", "SUPPORT", "FLEX"].includes(role)
            ? role
            : "FLEX") as "RUSHER" | "IGL" | "SNIPER" | "SUPPORT" | "FLEX",
          isSubstitute: false,
        };
      });

    const members = [
      {
        ign: user.ign,
        ffUid: user.ffUid,
        inGameRole: user.inGameRole,
        isSubstitute: false,
      },
      ...extraMembers,
    ];

    const res = await apiFetch("/api/teams", {
      method: "POST",
      body: JSON.stringify({
        name: teamName,
        tag: teamTag,
        region: teamRegion || "India",
        logoAccent: "#7759c2",
        members,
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
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <section className="border-b border-[#d1d0d3] py-14">
        <div className="mx-auto flex max-w-[1170px] flex-wrap items-end justify-between gap-4 px-4 sm:px-6">
          <div>
            <p className="type-eyebrow-sm text-[#74717a]">
              [ {user.role} · {user.inGameRole} ]
            </p>
            <h1 className="type-h1 mt-2 flex items-center gap-2.5 text-[#18171d]">
              {user.ign}
              {user.verified && <CheckCircle2 className="h-7 w-7 text-[#7759c2]" />}
            </h1>
            <p className="mt-2 font-mono text-[12px] text-[#74717a]">
              FF UID: {user.ffUid} · {user.maskedEmail}
            </p>
          </div>
          <Link href="/tournaments" className="btn-primary">
            Browse tournaments
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-[1170px] space-y-10 px-4 py-12 sm:px-6">
        <div className="grid grid-cols-3 gap-px border border-[#d1d0d3] bg-[#d1d0d3]">
          {[
            { label: "[ MATCHES ]", value: user.stats.matchesPlayed, icon: Trophy },
            { label: "[ KILLS ]", value: user.stats.kills, icon: Users },
            { label: "[ BOOYAHS ]", value: user.stats.booyahs, icon: CheckCircle2 },
          ].map((s) => (
            <div key={s.label} className="bg-[#fcfbfc] p-3.5 sm:p-6">
              <p className="font-mono text-[9px] uppercase text-[#74717a] sm:text-[11px]">{s.label}</p>
              <p className="type-stat-mono mt-1.5 !text-[24px] text-[#18171d] sm:mt-2 sm:!text-[36px]">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="border border-[#d1d0d3] bg-[#fcfbfc] p-6">
              <h2 className="type-h4 flex items-center gap-2 text-[#18171d]">
                <Users className="h-5 w-5 text-[#fc6d26]" />
                My squads ({teams.length})
              </h2>
              <div className="mt-5 space-y-3">
                {teams.map((tm) => (
                  <div key={tm.id} className="border border-[#d1d0d3] bg-[#f2f1f5] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="h-7 w-1" style={{ backgroundColor: tm.logoAccent }} />
                        <div>
                          <p className="font-[660] text-[#18171d]">
                            {tm.name}{" "}
                            <span className="font-mono text-[12px] font-normal text-[#74717a]">
                              [{tm.tag}]
                            </span>
                          </p>
                          <p className="font-mono text-[11px] text-[#74717a]">
                            {tm.region} · Invite: {tm.inviteCode}
                          </p>
                        </div>
                      </div>
                      <span className="badge-pill">{tm.members.length} Players</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {tm.members.map((m, i) => (
                        <span
                          key={i}
                          className="border border-[#d1d0d3] bg-[#fcfbfc] px-2.5 py-1 font-mono text-[11px] text-[#18171d]"
                        >
                          {m.ign} ({m.inGameRole})
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                {teams.length === 0 && (
                  <p className="text-[14px] text-[#74717a]">No squads yet. Create one below.</p>
                )}
              </div>

              <form onSubmit={handleCreateTeam} className="mt-6 space-y-4 border-t border-[#e8e7eb] pt-6">
                <p className="flex items-center gap-1.5 font-mono text-[12px] uppercase text-[#74717a]">
                  <Plus className="h-3.5 w-3.5 text-[#fc6d26]" /> [ CREATE SQUAD ]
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
                    placeholder="City / Region"
                    className="input-console !h-[42px]"
                  />
                </div>
                <textarea
                  rows={3}
                  value={membersText}
                  onChange={(e) => setMembersText(e.target.value)}
                  className="w-full rounded-[4px] border border-[#18171d] bg-white px-3.5 py-2.5 font-mono text-[12px] text-[#18171d] placeholder:text-[#666666] focus:outline-2 focus:outline-[#7759c2]"
                  placeholder="Optional teammates — one per line: IGN:UID:ROLE"
                />
                <button type="submit" className="btn-primary !h-[42px] !text-[14px]">
                  Create squad
                </button>
              </form>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <VoiceRoomPanel
              roomSlug="main-lobby"
              scope={teams.length > 0 ? "squad" : "lobby"}
              teamId={teams[0]?.id}
              title={teams.length > 0 ? `Squad Voice — ${teams[0].name}` : "Lobby Voice"}
              subtitle="Talk with your squad directly inside the dashboard."
            />

            <form onSubmit={handleSaveProfile} className="space-y-4 border border-[#d1d0d3] bg-[#fcfbfc] p-6">
              <h2 className="type-h4 text-[#18171d]">Profile settings</h2>
              <label className="flex items-center gap-2.5 text-[14px] text-[#18171d]">
                <input
                  type="checkbox"
                  checked={lft}
                  onChange={(e) => setLft(e.target.checked)}
                  className="h-4 w-4 accent-[#18171d]"
                />
                Show Looking For Team (LFT) badge publicly
              </label>
              <button type="submit" className="btn-outline !h-[42px] !text-[14px]">
                Save settings
              </button>
            </form>

            <Link href="/voice" className="btn-outline w-full">
              <Mic className="h-4 w-4 text-[#fc6d26]" /> Open voice hub
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
