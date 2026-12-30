"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";

interface InviteTeamPreview {
  id: string;
  name: string;
  tag: string;
  region: string;
  logoAccent: string;
  memberCount: number;
  maxMembers: number;
  members: { ign: string; inGameRole: string; isSubstitute: boolean }[];
}

export default function JoinSquadPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const { user, loading: authLoading, pushToast } = useAuth();
  const [team, setTeam] = useState<InviteTeamPreview | null>(null);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const res = await apiFetch<{ team: InviteTeamPreview; alreadyMember: boolean }>(
        `/api/teams/join?code=${encodeURIComponent(code)}`
      );
      if (!alive) return;
      if (!res.ok) {
        setError(res.data.error || "Invite link not found.");
      } else {
        setTeam(res.data.team);
        setAlreadyMember(res.data.alreadyMember);
      }
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [code]);

  const handleJoin = async () => {
    setJoining(true);
    const res = await apiFetch<{ alreadyMember: boolean; team: InviteTeamPreview }>(
      "/api/teams/join",
      {
        method: "POST",
        body: JSON.stringify({ inviteCode: code }),
      }
    );
    setJoining(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not join", detail: res.data.error });
      return;
    }
    setJoined(true);
    setAlreadyMember(true);
    pushToast({ tone: "success", title: "Joined squad!" });
  };

  if (loading || authLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center font-mono text-[13px] text-[#9aa0b4]">
        Loading invite...
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-[#ff6a00]" />
        <h1 className="type-h3 mt-4 text-[#f4f5f8]">Invite unavailable</h1>
        <p className="mt-2 text-[14px] text-[#9aa0b4]">{error || "This link is invalid."}</p>
        <Link href="/dashboard" className="btn-primary mt-6">
          Open dashboard
        </Link>
      </div>
    );
  }

  const isFull = team.memberCount >= team.maxMembers && !alreadyMember;

  return (
    <div className="bg-[#0c0d14] py-16 text-[#f4f5f8]">
      <div className="mx-auto max-w-md px-4">
        <div className="border border-white/12 bg-[#0c0d14]">
          <div
            aria-hidden="true"
            className="h-[3px] w-full"
            style={{
              backgroundImage: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
            }}
          />
          <div className="p-6 sm:p-8">
            <p className="font-mono text-[11px] uppercase text-[#9aa0b4]">[ SQUAD INVITE ]</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="h-10 w-1.5" style={{ backgroundColor: team.logoAccent }} />
              <div>
                <h1 className="text-[24px] font-[660] leading-tight text-[#f4f5f8]">
                  {team.name}{" "}
                  <span className="font-mono text-[13px] font-normal text-[#9aa0b4]">
                    [{team.tag}]
                  </span>
                </h1>
                <p className="font-mono text-[11px] text-[#9aa0b4]">
                  {team.region} · {team.memberCount}/{team.maxMembers} players
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-4">
              <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#9aa0b4]">
                <Users className="h-3.5 w-3.5 text-[#ff6a00]" /> Current roster
              </p>
              <div className="flex flex-wrap gap-2">
                {team.members.map((m, i) => (
                  <span
                    key={i}
                    className="border border-white/12 bg-[#141622] px-2.5 py-1 font-mono text-[11px] text-[#f4f5f8]"
                  >
                    {m.ign} ({m.inGameRole})
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {joined || alreadyMember ? (
                <div className="space-y-3">
                  <p className="flex items-center gap-2 border border-white/12 bg-[#141622] px-4 py-3 text-[14px] text-[#f4f5f8]">
                    <CheckCircle2 className="h-4 w-4 text-[#38bdf8]" />
                    You are in {team.name}.
                  </p>
                  <Link href="/dashboard" className="btn-primary w-full">
                    Go to dashboard
                  </Link>
                </div>
              ) : !user ? (
                <div className="space-y-2.5">
                  <Link href="/login" className="btn-primary w-full">
                    Sign in to join squad
                  </Link>
                  <Link href="/register" className="btn-outline w-full">
                    Create player account
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isFull || joining}
                  onClick={handleJoin}
                  className="btn-primary w-full disabled:opacity-50"
                >
                  {isFull ? "Squad is full (5/5)" : joining ? "Joining..." : "Join squad"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
