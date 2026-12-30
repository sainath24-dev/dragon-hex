"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, Plus, Trash2, Users, X } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { useAuth } from "./providers";
import type { Team, TournamentFormat } from "@/lib/types";

interface TeammateRow {
  ign: string;
  ffUid: string;
}

export interface EasyRegisterTarget {
  kind: "TOURNAMENT" | "LOBBY";
  idOrSlug: string;
  title: string;
  format: TournamentFormat;
  gameMode?: "BR" | "CS";
  subtitle?: string;
}

export function EasyRegisterModal({
  target,
  open,
  onClose,
  onSuccess,
}: {
  target: EasyRegisterTarget | null;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { user, pushToast } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [mode, setMode] = useState<"EXISTING" | "QUICK">("EXISTING");
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [teamTag, setTeamTag] = useState("");
  const [teammates, setTeammates] = useState<TeammateRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!open || !target) return;
    setDone(false);
    setErrorMsg("");
    setTeamName("");
    setTeamTag("");
    setTeammates(
      target.format === "DUO" ? [{ ign: "", ffUid: "" }] : [{ ign: "", ffUid: "" }]
    );

    if (!user || target.format === "SOLO") return;
    apiFetch<{ teams: Team[] }>("/api/teams?mine=true").then((res) => {
      if (res.ok && res.data.teams.length > 0) {
        setTeams(res.data.teams);
        setSelectedTeamId(res.data.teams[0].id);
        setMode("EXISTING");
      } else {
        setTeams([]);
        setMode("QUICK");
      }
    });
  }, [open, target, user]);

  if (!open || !target) return null;

  const maxTeammates = target.format === "DUO" ? 1 : 4;

  const updateTeammate = (idx: number, field: keyof TeammateRow, val: string) => {
    setTeammates((prev) =>
      prev.map((row, i) =>
        i === idx
          ? { ...row, [field]: field === "ffUid" ? val.replace(/\D/g, "").slice(0, 14) : val }
          : row
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    let payload: Record<string, unknown>;
    if (target.format === "SOLO") {
      payload = { entryType: "SOLO" };
    } else if (mode === "EXISTING") {
      if (!selectedTeamId) {
        setErrorMsg("Select a squad or switch to Quick New Team.");
        return;
      }
      payload = { entryType: "TEAM", teamId: selectedTeamId };
    } else {
      const cleaned = teammates
        .filter((tm) => tm.ign.trim() || tm.ffUid.trim())
        .map((tm) => ({ ign: tm.ign.trim(), ffUid: tm.ffUid.trim() }));
      if (!teamName.trim() || !teamTag.trim()) {
        setErrorMsg("Enter your team name and 2–4 letter tag.");
        return;
      }
      if (cleaned.some((tm) => tm.ign.length < 2 || !/^\d{7,14}$/.test(tm.ffUid))) {
        setErrorMsg("Each teammate needs a valid IGN and 7–14 digit FF UID.");
        return;
      }
      payload = {
        entryType: "TEAM",
        quickTeam: {
          name: teamName.trim(),
          tag: teamTag.trim().toUpperCase(),
          region: "India",
          teammates: cleaned,
        },
      };
    }

    const endpoint =
      target.kind === "TOURNAMENT"
        ? `/api/tournaments/${encodeURIComponent(target.idOrSlug)}/register`
        : "/api/scrims";

    if (target.kind === "LOBBY") {
      payload.slotId = target.idOrSlug;
    }

    setSubmitting(true);
    const res = await apiFetch(endpoint, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.data.error || "Could not complete registration.");
      return;
    }

    setDone(true);
    pushToast({ tone: "success", title: "Slot confirmed", detail: target.title });
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#090a10]/80 p-3 backdrop-blur-sm sm:p-4">
      <div className="shadow-spotlight relative max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-white/12 bg-[#0c0d14] text-[#f4f5f8]">
        <div
          aria-hidden="true"
          className="h-[3px] w-full"
          style={{
            backgroundImage: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
          }}
        />
        <div className="flex items-start justify-between gap-4 border-b border-white/12 bg-[#141622] px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase text-[#9aa0b4]">
              [ QUICK REGISTER · {target.gameMode ? `${target.gameMode} · ` : ""}{target.format} ]
            </p>
            <h2 className="type-h4 mt-0.5 text-[#f4f5f8]">{target.title}</h2>
            {target.subtitle && (
              <p className="mt-1 text-[13px] text-[#9aa0b4]">{target.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[4px] border border-white/12 bg-[#0c0d14] p-1.5 text-[#f4f5f8] hover:bg-[#1b1d2b]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {!user ? (
            <div className="space-y-4 py-3 text-center">
              <Lock className="mx-auto h-8 w-8 text-[#ff6a00]" />
              <p className="text-[15px] text-[#9aa0b4]">
                Sign in once to confirm your slot in seconds.
              </p>
              <div className="flex justify-center gap-3">
                <Link href="/login" className="btn-primary">
                  Sign in
                </Link>
                <Link href="/register" className="btn-outline">
                  Create account
                </Link>
              </div>
            </div>
          ) : done ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#38bdf8]" />
              <h3 className="type-h3 text-[#f4f5f8]">Registration confirmed</h3>
              <p className="text-[14px] text-[#9aa0b4]">
                Your slot is locked. Room ID &amp; password will be released before match start.
              </p>
              <button type="button" onClick={onClose} className="btn-primary">
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {errorMsg && (
                <div className="promo-peach-note border border-[#e53c97] px-4 py-2.5 text-[13px] text-[#f4f5f8]">
                  {errorMsg}
                </div>
              )}

              {target.format === "SOLO" ? (
                <div className="border border-white/12 bg-[#141622] p-4">
                  <p className="font-mono text-[10px] uppercase text-[#9aa0b4]">
                    [ 1-CLICK SOLO ENTRY ]
                  </p>
                  <p className="mt-1 text-[18px] font-[660] text-[#f4f5f8]">{user.ign}</p>
                  <p className="font-mono text-[12px] text-[#9aa0b4]">
                    FF UID: {user.ffUid}
                  </p>
                </div>
              ) : (
                <>
                  {/* Mode Switcher */}
                  <div className="grid grid-cols-2 gap-1 border border-white/12 bg-[#1b1d2b] p-1">
                    <button
                      type="button"
                      onClick={() => setMode("EXISTING")}
                      className={`h-[38px] rounded-[4px] text-[13px] font-[600] transition ${
                        mode === "EXISTING"
                          ? "bg-gradient-to-r from-[#ff2a1f] to-[#ff6a00] text-white"
                          : "text-[#f4f5f8] hover:bg-[#0c0d14]/60"
                      }`}
                    >
                      My squads ({teams.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("QUICK")}
                      className={`h-[38px] rounded-[4px] text-[13px] font-[600] transition ${
                        mode === "QUICK"
                          ? "bg-gradient-to-r from-[#ff2a1f] to-[#ff6a00] text-white"
                          : "text-[#f4f5f8] hover:bg-[#0c0d14]/60"
                      }`}
                    >
                      Quick new team
                    </button>
                  </div>

                  {mode === "EXISTING" ? (
                    teams.length > 0 ? (
                      <div>
                        <label className="mb-1.5 block text-[14px] font-[600] text-[#f4f5f8]">
                          Choose squad
                        </label>
                        <select
                          value={selectedTeamId}
                          onChange={(e) => setSelectedTeamId(e.target.value)}
                          className="input-console"
                        >
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} [{t.tag}] — {t.members.length} player(s)
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="border border-white/12 bg-[#141622] p-4 text-[13px] text-[#9aa0b4]">
                        No saved squads yet — switch to <strong>Quick new team</strong> to register
                        right here.
                      </div>
                    )
                  ) : (
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[13px] font-[600] text-[#f4f5f8]">
                            Team name
                          </label>
                          <input
                            required
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="e.g. Team Alpha"
                            className="input-console !h-[42px]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[13px] font-[600] text-[#f4f5f8]">
                            Tag (2–4)
                          </label>
                          <input
                            required
                            maxLength={4}
                            value={teamTag}
                            onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
                            placeholder="ALP"
                            className="input-console !h-[42px] font-mono uppercase"
                          />
                        </div>
                      </div>

                      <div className="border border-white/10 bg-[#141622] p-3 text-[12px] text-[#9aa0b4]">
                        <Users className="mr-1.5 inline h-3.5 w-3.5 text-[#ff6a00]" />
                        Captain added automatically: <strong className="text-[#f4f5f8]">{user.ign}</strong>{" "}
                        ({user.ffUid})
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-[600] text-[#f4f5f8]">
                            Teammates (optional now)
                          </span>
                          {teammates.length < maxTeammates && (
                            <button
                              type="button"
                              onClick={() =>
                                setTeammates((prev) => [...prev, { ign: "", ffUid: "" }])
                              }
                              className="inline-flex items-center gap-1 text-[12px] font-[600] text-[#38bdf8]"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add player
                            </button>
                          )}
                        </div>
                        {teammates.map((tm, idx) => (
                          <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-11">
                            <input
                              value={tm.ign}
                              onChange={(e) => updateTeammate(idx, "ign", e.target.value)}
                              placeholder={`Player ${idx + 2} IGN`}
                              className="input-console !h-[40px] sm:col-span-5"
                            />
                            <div className="flex gap-2 sm:col-span-6">
                              <input
                                value={tm.ffUid}
                                inputMode="numeric"
                                onChange={(e) => updateTeammate(idx, "ffUid", e.target.value)}
                                placeholder="FF UID"
                                className="input-console !h-[40px] flex-1 font-mono"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setTeammates((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[4px] border border-white/12 text-[#9aa0b4] hover:text-white"
                                aria-label="Remove teammate"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting
                  ? "Confirming..."
                  : target.format === "SOLO"
                  ? "Confirm solo slot"
                  : "Confirm registration"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
