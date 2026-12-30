"use client";

import { useState } from "react";
import { Pencil, Plus, Search, Trash2, Users, X, Zap } from "lucide-react";
import { AdminImagePicker } from "./admin-image-picker";
import { useAuth } from "./providers";
import { apiFetch, formatInr } from "@/lib/client-api";
import { FREE_FIRE_MAPS } from "@/lib/site-config";
import type { NormalizedLobby } from "@/lib/lobbies";

type FormState = {
  category: "SCRIMS" | "CHAMPION_RUSH";
  gameMode: "BR" | "CS";
  format: "SQUAD" | "DUO" | "SOLO";
  title: string;
  dateLabel: string;
  timeIst: string;
  mapRotation: string[];
  matchesCount: number;
  rushTargetPts: number;
  entryFeeInr: number;
  prizePoolInr: number;
  maxSlots: number;
  status: "OPEN" | "FULL" | "LIVE" | "COMPLETED";
  tier: "T1" | "T2" | "OPEN";
  gunAttributes: "ON" | "OFF";
  characterSkills: "ON" | "OFF";
  loadout: string;
  roomReleaseNote: string;
  rulesSummary: string;
  coverImage: string;
};

const EMPTY_FORM: FormState = {
  category: "SCRIMS",
  gameMode: "BR",
  format: "SQUAD",
  title: "",
  dateLabel: "Daily",
  timeIst: "08:00 PM",
  mapRotation: ["Bermuda", "Purgatory", "Kalahari"],
  matchesCount: 3,
  rushTargetPts: 80,
  entryFeeInr: 0,
  prizePoolInr: 0,
  maxSlots: 12,
  status: "OPEN",
  tier: "OPEN",
  gunAttributes: "OFF",
  characterSkills: "ON",
  loadout: "Default",
  roomReleaseNote: "Room ID & password release 10 min before match.",
  rulesSummary: "Mobile only · No emulator or hacks · POV required on request.",
  coverImage: "",
};

export function AdminLobbiesManager({
  lobbies,
  isAdmin,
  onReload,
}: {
  lobbies: NormalizedLobby[];
  isAdmin: boolean;
  onReload: () => void;
}) {
  const { pushToast } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterCat, setFilterCat] = useState<"ALL" | "SCRIMS" | "CHAMPION_RUSH">("ALL");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visible = lobbies.filter((l) => {
    if (filterCat !== "ALL" && l.category !== filterCat) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      l.title.toLowerCase().includes(q) ||
      l.timeIst.toLowerCase().includes(q) ||
      l.tier.toLowerCase().includes(q) ||
      l.gameMode.toLowerCase().includes(q) ||
      l.format.toLowerCase().includes(q)
    );
  });

  const toggleMap = (map: string) => {
    setForm((prev) => {
      const exists = prev.mapRotation.includes(map);
      if (exists && prev.mapRotation.length === 1) return prev;
      return {
        ...prev,
        mapRotation: exists
          ? prev.mapRotation.filter((m) => m !== map)
          : [...prev.mapRotation, map].slice(0, 6),
      };
    });
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (slot: NormalizedLobby) => {
    setEditingId(slot.id);
    setConfirmDeleteId(null);
    setForm({
      category: slot.category,
      gameMode: slot.gameMode,
      format: slot.format,
      title: slot.title,
      dateLabel: slot.dateLabel,
      timeIst: slot.timeIst,
      mapRotation: slot.mapRotation.length > 0 ? slot.mapRotation : ["Bermuda"],
      matchesCount: slot.matchesCount,
      rushTargetPts: slot.rushTargetPts ?? 80,
      entryFeeInr: slot.entryFeeInr,
      prizePoolInr: slot.prizePoolInr,
      maxSlots: slot.maxSlots,
      status: slot.status,
      tier: slot.tier,
      gunAttributes: slot.gunAttributes,
      characterSkills: slot.characterSkills,
      loadout: slot.loadout,
      roomReleaseNote: slot.roomReleaseNote,
      rulesSummary: slot.rulesSummary,
      coverImage: slot.coverImage || "",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mapRotation = form.mapRotation.length > 0 ? form.mapRotation : ["Bermuda"];

    const payload = {
      category: form.category,
      gameMode: form.gameMode,
      format: form.format,
      title: form.title.trim(),
      dateLabel: form.dateLabel.trim() || "Daily",
      timeIst: form.timeIst.trim() || "08:00 PM",
      mapRotation,
      matchesCount: Number(form.matchesCount),
      rushTargetPts: form.category === "CHAMPION_RUSH" ? Number(form.rushTargetPts) : undefined,
      entryFeeInr: Number(form.entryFeeInr),
      prizePoolInr: Number(form.prizePoolInr),
      maxSlots: Number(form.maxSlots),
      status: form.status,
      tier: form.tier,
      gunAttributes: form.gunAttributes,
      characterSkills: form.characterSkills,
      loadout: form.loadout.trim() || "Default",
      roomReleaseNote: form.roomReleaseNote.trim(),
      rulesSummary: form.rulesSummary.trim(),
      coverImage: form.coverImage.trim(),
    };

    setSaving(true);
    const res = editingId
      ? await apiFetch(`/api/admin/lobbies/${encodeURIComponent(editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      : await apiFetch("/api/admin/lobbies", {
          method: "POST",
          body: JSON.stringify(payload),
        });
    setSaving(false);

    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", detail: res.data.error });
      return;
    }

    pushToast({
      tone: "success",
      title: editingId ? "Lobby updated" : "Lobby published",
    });
    closeModal();
    onReload();
  };

  const handleQuickStatus = async (id: string, status: FormState["status"]) => {
    const res = await apiFetch(`/api/admin/lobbies/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Status update failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: `Marked ${status}` });
    onReload();
  };

  const handleDelete = async (id: string, title: string) => {
    const res = await apiFetch(`/api/admin/lobbies/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Delete failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: "Lobby removed", detail: title });
    setConfirmDeleteId(null);
    onReload();
  };

  const inputCls =
    "h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[13px] text-[#fcfbfc] placeholder:text-[#c4cbe0] focus:border-[#7759c2] focus:outline-none";
  const labelCls = "mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]";

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[22px] font-[660] tracking-[-0.02em] text-[#fcfbfc]">
            Scrims &amp; Champion Rush
          </h2>
          <p className="mt-0.5 text-[13px] text-[#c4cbe0]">
            {lobbies.length} scheduled lobbies across BR/CS and Squad/Duo/Solo.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="btn-primary-inverse !h-[42px] w-full !px-5 !text-[13px] sm:w-auto"
          >
            <Plus className="h-4 w-4" /> New Lobby
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 border border-[#45424d] bg-[#24232a] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
          {(["ALL", "SCRIMS", "CHAMPION_RUSH"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`h-[36px] shrink-0 whitespace-nowrap rounded-[4px] px-3.5 text-[12px] font-[600] transition ${
                filterCat === cat
                  ? "bg-[#fcfbfc] text-[#18171d]"
                  : "border border-[#45424d] text-[#c4cbe0] hover:text-[#fcfbfc]"
              }`}
            >
              {cat === "ALL"
                ? `All (${lobbies.length})`
                : cat === "SCRIMS"
                ? `Scrims (${lobbies.filter((x) => x.category === "SCRIMS").length})`
                : `Rush (${lobbies.filter((x) => x.category === "CHAMPION_RUSH").length})`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-60">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#c4cbe0]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or time..."
            className="h-[36px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] pl-8 pr-3 text-[12px] text-[#fcfbfc] placeholder:text-[#c4cbe0] focus:border-[#7759c2] focus:outline-none"
          />
        </div>
      </div>

      {/* Spacious Full-Width Card List */}
      {visible.length > 0 ? (
        <div className="grid gap-3 xl:grid-cols-2">
          {visible.map((slot) => (
            <div key={slot.id} className="flex flex-col border border-[#45424d] bg-[#24232a] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase">
                  <span className="bg-[#3a3a3f] px-2 py-0.5 text-[#fcfbfc]">
                    {slot.category === "CHAMPION_RUSH" ? "RUSH" : "SCRIM"}
                  </span>
                  <span className="border border-[#45424d] px-2 py-0.5 text-[#fcdfd2]">
                    {slot.gameMode} · {slot.format}
                  </span>
                  <span className="border border-[#45424d] px-2 py-0.5 text-[#c4cbe0]">
                    {slot.tier}
                  </span>
                  {slot.rushTargetPts && (
                    <span className="inline-flex items-center gap-1 border border-[#fc6d26]/60 px-2 py-0.5 text-[#fcdfd2]">
                      <Zap className="h-3 w-3 text-[#fc6d26]" /> {slot.rushTargetPts} PTS
                    </span>
                  )}
                </div>

                {isAdmin && (
                  <select
                    value={slot.status}
                    aria-label={`Status for ${slot.title}`}
                    onChange={(e) =>
                      handleQuickStatus(slot.id, e.target.value as FormState["status"])
                    }
                    className="h-[30px] rounded-[4px] border border-[#45424d] bg-[#18171d] px-2 font-mono text-[10px] text-[#fcfbfc]"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="FULL">FULL</option>
                    <option value="LIVE">LIVE</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                )}
              </div>

              <div className="mt-2.5 flex items-start gap-3">
                {slot.coverImage && (
                  <img
                    src={slot.coverImage}
                    alt={slot.title}
                    className="h-14 w-24 shrink-0 border border-[#45424d] bg-[#18171d] object-cover"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="text-[18px] font-[660] leading-snug text-[#fcfbfc]">
                    {slot.title}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-[#c4cbe0]">
                    {slot.dateLabel} · {slot.timeIst} IST · {slot.bookedCount}/{slot.maxSlots} slots ·{" "}
                    {slot.entryFeeInr === 0 ? "Free" : formatInr(slot.entryFeeInr)} · Prize{" "}
                    {formatInr(slot.prizePoolInr)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#45424d]/70 pt-3">
                <button
                  type="button"
                  onClick={() => setExpandedId(expandedId === slot.id ? null : slot.id)}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-[4px] border border-[#45424d] px-3 text-[12px] text-[#fcfbfc] hover:border-[#fcfbfc]"
                >
                  <Users className="h-3.5 w-3.5" /> Entries ({slot.entries.length})
                </button>

                {isAdmin &&
                  (confirmDeleteId === slot.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDelete(slot.id, slot.title)}
                        className="h-[34px] rounded-[4px] bg-[#fcfbfc] px-3 text-[12px] font-[660] text-[#18171d]"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-[34px] rounded-[4px] border border-[#45424d] px-2.5 text-[12px] text-[#c4cbe0]"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(slot)}
                        className="inline-flex h-[34px] items-center gap-1 rounded-[4px] bg-[#fcfbfc] px-3 text-[12px] font-[660] text-[#18171d] hover:bg-[#e8e7eb]"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(slot.id)}
                        aria-label={`Delete ${slot.title}`}
                        className="ml-auto inline-flex h-[34px] items-center rounded-[4px] border border-[#45424d] px-2.5 text-[#c4cbe0] hover:border-[#e53c97] hover:text-[#fcdfd2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ))}
              </div>

              {expandedId === slot.id && (
                <div className="mt-3 space-y-2.5 border-t border-[#45424d] pt-3">
                  <p className="font-mono text-[11px] text-[#c4cbe0]">
                    Maps: {slot.mapRotation.join(" · ")} | Gun: {slot.gunAttributes} | Skills:{" "}
                    {slot.characterSkills}
                  </p>
                  {slot.entries.length > 0 ? (
                    <div className="space-y-1.5">
                      {slot.entries.map((ent, idx) => (
                        <div
                          key={ent.id}
                          className="border border-[#45424d] bg-[#18171d] px-3 py-2 text-[12px]"
                        >
                          <p className="font-[660] text-[#fcfbfc]">
                            #{idx + 1} {ent.displayName}{" "}
                            {ent.tag && (
                              <span className="font-mono text-[#c4cbe0]">[{ent.tag}]</span>
                            )}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#c4cbe0]">
                            {ent.roster.map((r) => `${r.ign} (${r.ffUid})`).join(" · ")}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[12px] text-[#c4cbe0]">No registrations yet.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-[#45424d] bg-[#24232a] p-12 text-center text-[14px] text-[#c4cbe0]">
          No lobbies match your filter.
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#18171d]/85 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto border border-[#45424d] bg-[#24232a] text-[#fcfbfc]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#45424d] bg-[#212028] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#fcdfd2]">
                  {editingId ? "[ EDIT LOBBY ]" : "[ NEW LOBBY ]"}
                </p>
                <h3 className="text-[18px] font-[660]">
                  {editingId ? "Edit lobby" : "Create Scrim or Rush"}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="rounded-[4px] border border-[#45424d] p-1.5 text-[#c4cbe0] hover:text-[#fcfbfc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Section</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as FormState["category"] })
                    }
                    className={inputCls}
                  >
                    <option value="SCRIMS">Scrims</option>
                    <option value="CHAMPION_RUSH">Champion Rush</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Mode</label>
                  <select
                    value={form.gameMode}
                    onChange={(e) => {
                      const gameMode = e.target.value as "BR" | "CS";
                      setForm({
                        ...form,
                        gameMode,
                        maxSlots:
                          gameMode === "CS"
                            ? 2
                            : form.format === "SOLO"
                            ? 48
                            : form.format === "DUO"
                            ? 24
                            : 12,
                        matchesCount: gameMode === "CS" ? 7 : 3,
                      });
                    }}
                    className={inputCls}
                  >
                    <option value="BR">BR</option>
                    <option value="CS">CS</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Format</label>
                  <select
                    value={form.format}
                    onChange={(e) => {
                      const format = e.target.value as "SQUAD" | "DUO" | "SOLO";
                      setForm({
                        ...form,
                        format,
                        maxSlots:
                          form.gameMode === "CS"
                            ? 2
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
              </div>

              <div>
                <label className={labelCls}>Title</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Night T1 BR Squad Scrim"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className={labelCls}>Date</label>
                  <input
                    value={form.dateLabel}
                    onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Time (IST)</label>
                  <input
                    value={form.timeIst}
                    onChange={(e) => setForm({ ...form, timeIst: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tier</label>
                  <select
                    value={form.tier}
                    onChange={(e) =>
                      setForm({ ...form, tier: e.target.value as FormState["tier"] })
                    }
                    className={inputCls}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="T2">T2</option>
                    <option value="T1">T1</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as FormState["status"] })
                    }
                    className={inputCls}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="FULL">FULL</option>
                    <option value="LIVE">LIVE</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className={labelCls}>
                    {form.gameMode === "CS" ? "Rounds" : "Matches"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={form.matchesCount}
                    onChange={(e) => setForm({ ...form, matchesCount: Number(e.target.value) })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Slots</label>
                  <input
                    type="number"
                    min={2}
                    max={64}
                    value={form.maxSlots}
                    onChange={(e) => setForm({ ...form, maxSlots: Number(e.target.value) })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Entry ₹</label>
                  <input
                    type="number"
                    min={0}
                    value={form.entryFeeInr}
                    onChange={(e) => setForm({ ...form, entryFeeInr: Number(e.target.value) })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Prize ₹</label>
                  <input
                    type="number"
                    min={0}
                    value={form.prizePoolInr}
                    onChange={(e) => setForm({ ...form, prizePoolInr: Number(e.target.value) })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Maps (pick 1–6)</label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {FREE_FIRE_MAPS.map((map) => {
                    const active = form.mapRotation.includes(map);
                    return (
                      <button
                        key={map}
                        type="button"
                        onClick={() => toggleMap(map)}
                        className={`rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] ${
                          active
                            ? "border-[#fcfbfc] bg-[#fcfbfc] text-[#18171d]"
                            : "border-[#45424d] bg-[#18171d] text-[#c4cbe0]"
                        }`}
                      >
                        {map}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className={labelCls}>Gun Attr</label>
                  <select
                    value={form.gunAttributes}
                    onChange={(e) =>
                      setForm({ ...form, gunAttributes: e.target.value as "ON" | "OFF" })
                    }
                    className={inputCls}
                  >
                    <option value="OFF">OFF</option>
                    <option value="ON">ON</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Char Skills</label>
                  <select
                    value={form.characterSkills}
                    onChange={(e) =>
                      setForm({ ...form, characterSkills: e.target.value as "ON" | "OFF" })
                    }
                    className={inputCls}
                  >
                    <option value="ON">ON</option>
                    <option value="OFF">OFF</option>
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className={labelCls}>Loadout</label>
                  <input
                    value={form.loadout}
                    onChange={(e) => setForm({ ...form, loadout: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              {form.category === "CHAMPION_RUSH" && (
                <div>
                  <label className={labelCls}>Champion Rush Target Points</label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={form.rushTargetPts}
                    onChange={(e) => setForm({ ...form, rushTargetPts: Number(e.target.value) })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              )}

              <div>
                <label className={labelCls}>Room Release Note</label>
                <input
                  value={form.roomReleaseNote}
                  onChange={(e) => setForm({ ...form, roomReleaseNote: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Rules Summary</label>
                <textarea
                  rows={2}
                  value={form.rulesSummary}
                  onChange={(e) => setForm({ ...form, rulesSummary: e.target.value })}
                  className="w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 py-2 text-[13px] text-[#fcfbfc] focus:border-[#7759c2] focus:outline-none"
                />
              </div>

              <AdminImagePicker
                value={form.coverImage}
                onChange={(coverImage) => setForm({ ...form, coverImage })}
              />

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary-inverse !h-[44px] flex-1 !text-[14px]"
                >
                  {saving ? "Saving..." : editingId ? "Save changes" : "Publish lobby"}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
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
