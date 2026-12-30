"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Lock, Plus, Search, Shield, Trash2, Unlock, X } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import type {
  UserRole,
  VoiceChannel,
  VoiceChannelCategory,
  VoiceChannelPreset,
  VoiceServerConfig,
} from "@/lib/types";

export interface ServerMemberRow {
  id: string;
  ign: string;
  role: UserRole;
  avatarUrl?: string;
  serverRoleIds?: string[];
}

const ROLE_COLORS = [
  "#f23f43",
  "#e91e63",
  "#f0b232",
  "#23a55a",
  "#3498db",
  "#5865f2",
  "#9b59b6",
  "#1abc9c",
  "#e67e22",
  "#949ba4",
];

export function ServerSettingsModal({
  server,
  members,
  onClose,
  onServerUpdated,
  onMemberSiteRoleUpdated,
  pushToast,
}: {
  server: VoiceServerConfig;
  members: ServerMemberRow[];
  onClose: () => void;
  onServerUpdated: (next: VoiceServerConfig) => void;
  onMemberSiteRoleUpdated: (userId: string, nextRole: UserRole) => void;
  pushToast: (t: { tone: "success" | "error"; title: string; detail?: string }) => void;
}) {
  const [tab, setTab] = useState<"overview" | "roles" | "members">("overview");
  const [serverName, setServerName] = useState(server.serverName);
  const [welcomeNote, setWelcomeNote] = useState(server.welcomeNote);
  const [saving, setSaving] = useState(false);

  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("#5865f2");
  const [newRolePriority, setNewRolePriority] = useState(40);
  const [memberSearch, setMemberSearch] = useState("");

  const patchServer = async (payload: Record<string, unknown>, okTitle: string) => {
    setSaving(true);
    const res = await apiFetch<{ server: VoiceServerConfig }>("/api/voice/server", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", detail: res.data.error });
      return false;
    }
    onServerUpdated(res.data.server);
    pushToast({ tone: "success", title: okTitle });
    return true;
  };

  const toggleMemberRole = async (userId: string, roleId: string) => {
    const current = server.memberRoleIds[userId] ?? [];
    const next = current.includes(roleId)
      ? current.filter((id) => id !== roleId)
      : [...current, roleId];
    await patchServer(
      { action: "set_member_roles", userId, roleIds: next },
      "Member roles updated"
    );
  };

  const changeSiteRole = async (userId: string, role: "PLAYER" | "CAPTAIN" | "SCORER") => {
    const ok = await patchServer({ action: "set_site_role", userId, role }, "Account role updated");
    if (ok) onMemberSiteRoleUpdated(userId, role);
  };

  const filteredMembers = members.filter((m) =>
    m.ign.toLowerCase().includes(memberSearch.trim().toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-3 sm:p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="flex max-h-[88dvh] w-full max-w-[780px] flex-col overflow-hidden rounded-xl bg-[#313338] text-[#dbdee1] shadow-2xl sm:flex-row"
      >
        {/* Left Settings Nav */}
        <nav className="flex shrink-0 gap-1 border-b border-[#1e1f22] bg-[#2b2d31] p-3 sm:w-[190px] sm:flex-col sm:border-b-0 sm:border-r">
          <p className="mb-1 hidden px-2 text-[10px] font-bold uppercase tracking-wider text-[#949ba4] sm:block">
            Server Settings
          </p>
          {(
            [
              { key: "overview", label: "Overview" },
              { key: "roles", label: `Roles (${server.roles.length})` },
              { key: "members", label: `Members (${members.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-md px-3 py-2 text-left text-sm font-medium transition ${
                tab === item.key
                  ? "bg-[#404249] text-white"
                  : "text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Content */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-[#1e1f22] px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Shield className="h-4 w-4 text-[#5865f2]" />
              {tab === "overview" ? "Server Overview" : tab === "roles" ? "Roles" : "Members & Roles"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-[#949ba4] hover:bg-[#3f4147] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {tab === "overview" && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await patchServer(
                    { action: "update_server", serverName: serverName.trim(), welcomeNote: welcomeNote.trim() },
                    "Server saved"
                  );
                }}
                className="space-y-4"
              >
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#b5bac1]">
                    Server Name
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={40}
                    value={serverName}
                    onChange={(e) => setServerName(e.target.value)}
                    className="h-10 w-full rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#b5bac1]">
                    Welcome Line
                  </label>
                  <input
                    maxLength={160}
                    value={welcomeNote}
                    onChange={(e) => setWelcomeNote(e.target.value)}
                    className="h-10 w-full rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-md bg-[#5865f2] px-5 text-sm font-semibold text-white hover:bg-[#4752c4] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </form>
            )}

            {tab === "roles" && (
              <div className="space-y-5">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newRoleName.trim()) return;
                    const ok = await patchServer(
                      {
                        action: "create_role",
                        name: newRoleName.trim(),
                        color: newRoleColor,
                        priority: newRolePriority,
                      },
                      "Role created"
                    );
                    if (ok) setNewRoleName("");
                  }}
                  className="space-y-3 rounded-lg bg-[#2b2d31] p-4"
                >
                  <p className="text-xs font-bold uppercase text-[#b5bac1]">Create New Role</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      maxLength={24}
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      placeholder="e.g. Coach, Shotcaller"
                      className="h-9 rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#949ba4]">Rank</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={newRolePriority}
                        onChange={(e) => setNewRolePriority(Number(e.target.value) || 20)}
                        className="h-9 w-20 rounded-md bg-[#1e1f22] px-2 text-sm text-white outline-none"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="ml-auto inline-flex h-9 items-center gap-1 rounded-md bg-[#23a55a] px-3 text-xs font-bold text-[#0b120d] hover:bg-[#1e904d]"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ROLE_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewRoleColor(hex)}
                        className={`h-6 w-6 rounded-full border-2 transition ${
                          newRoleColor === hex ? "scale-110 border-white" : "border-transparent"
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Color ${hex}`}
                      />
                    ))}
                  </div>
                </form>

                <div className="space-y-2">
                  {server.roles.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 rounded-lg bg-[#2b2d31] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: r.color }}
                        />
                        <span className="text-sm font-semibold" style={{ color: r.color }}>
                          {r.name}
                        </span>
                        <span className="text-[11px] text-[#949ba4]">#{r.priority}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          patchServer({ action: "delete_role", roleId: r.id }, `Deleted ${r.name}`)
                        }
                        className="rounded p-1.5 text-[#949ba4] hover:bg-[#da373c] hover:text-white"
                        title="Delete role"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "members" && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#949ba4]" />
                  <input
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search player IGN..."
                    className="h-9 w-full rounded-md bg-[#1e1f22] pl-9 pr-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
                  />
                </div>

                <div className="space-y-2">
                  {filteredMembers.map((m) => {
                    const assigned = server.memberRoleIds[m.id] ?? [];
                    const canChangeSiteRole = m.role !== "ADMIN" && m.role !== "SUPER_ADMIN";
                    return (
                      <div key={m.id} className="space-y-2 rounded-lg bg-[#2b2d31] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 overflow-hidden rounded-full bg-[#5865f2]">
                              {m.avatarUrl ? (
                                <img src={m.avatarUrl} alt={m.ign} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                                  {m.ign.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <span className="text-sm font-semibold text-white">{m.ign}</span>
                          </div>
                          {canChangeSiteRole ? (
                            <select
                              value={m.role}
                              onChange={(e) =>
                                changeSiteRole(m.id, e.target.value as "PLAYER" | "CAPTAIN" | "SCORER")
                              }
                              className="h-8 rounded bg-[#1e1f22] px-2 text-xs text-white outline-none"
                            >
                              <option value="PLAYER">Player</option>
                              <option value="CAPTAIN">Captain</option>
                              <option value="SCORER">Lobby Host</option>
                            </select>
                          ) : (
                            <span className="rounded bg-[#5865f2]/25 px-2 py-0.5 text-[10px] font-bold uppercase text-[#c9cdfb]">
                              {m.role}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {server.roles.map((r) => {
                            const has = assigned.includes(r.id);
                            return (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => toggleMemberRole(m.id, r.id)}
                                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition"
                                style={{
                                  borderColor: has ? r.color : "#4e5058",
                                  backgroundColor: has ? `${r.color}30` : "transparent",
                                  color: has ? r.color : "#949ba4",
                                }}
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: r.color }}
                                />
                                {r.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function EditChannelModal({
  channel,
  isAdmin,
  onClose,
  onUpdated,
  onCleared,
  pushToast,
}: {
  channel: VoiceChannel;
  isAdmin: boolean;
  onClose: () => void;
  onUpdated: (channels: VoiceChannel[]) => void;
  onCleared: (channelId: string) => void;
  pushToast: (t: { tone: "success" | "error"; title: string; detail?: string }) => void;
}) {
  const [name, setName] = useState(channel.name);
  const [description, setDescription] = useState(channel.description);
  const [category, setCategory] = useState<VoiceChannelCategory>(channel.category);
  const [preset, setPreset] = useState<VoiceChannelPreset>(channel.preset);
  const [maxUsers, setMaxUsers] = useState(channel.maxUsers || 4);
  const [locked, setLocked] = useState(Boolean(channel.locked));
  const [slowmodeSec, setSlowmodeSec] = useState(channel.slowmodeSec ?? 0);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await apiFetch<{ channels: VoiceChannel[] }>(
      `/api/voice/channels/${encodeURIComponent(channel.id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          action: "update",
          name: name.trim(),
          description: description.trim(),
          preset,
          ...(channel.kind === "VOICE" ? { maxUsers } : {}),
          ...(isAdmin ? { category, locked, slowmodeSec } : {}),
        }),
      }
    );
    setSaving(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not save channel", detail: res.data.error });
      return;
    }
    onUpdated(res.data.channels);
    pushToast({ tone: "success", title: `Updated ${name.trim()}` });
    onClose();
  };

  const handleClear = async () => {
    const res = await apiFetch<{ channels: VoiceChannel[] }>(
      `/api/voice/channels/${encodeURIComponent(channel.id)}`,
      { method: "PATCH", body: JSON.stringify({ action: "clear_messages" }) }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Clear failed", detail: res.data.error });
      return;
    }
    onCleared(channel.id);
    pushToast({ tone: "success", title: `Cleared chat in ${channel.name}` });
  };

  const handleDelete = async () => {
    const res = await apiFetch<{ channels: VoiceChannel[] }>(
      `/api/voice/channels/${encodeURIComponent(channel.id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      pushToast({ tone: "error", title: "Delete failed", detail: res.data.error });
      return;
    }
    onUpdated(res.data.channels);
    pushToast({ tone: "success", title: `Deleted ${channel.name}` });
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-md overflow-hidden rounded-xl bg-[#313338] text-[#dbdee1] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#1e1f22] px-5 py-4">
          <h2 className="text-base font-bold text-white">Edit Channel</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#949ba4] hover:bg-[#3f4147] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#b5bac1]">Name</label>
            <input
              required
              minLength={2}
              maxLength={36}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#b5bac1]">Topic</label>
            <input
              maxLength={140}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-10 w-full rounded-md bg-[#1e1f22] px-3 text-sm text-white outline-none focus:ring-1 focus:ring-[#5865f2]"
            />
          </div>

          {isAdmin && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-[#b5bac1]">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VoiceChannelCategory)}
                  className="h-10 w-full rounded-md bg-[#1e1f22] px-2.5 text-sm text-white outline-none"
                >
                  <option value="FIND_TEAM">Find Team</option>
                  <option value="CUSTOM_IDP">Custom IDP</option>
                  <option value="PLAYER_ROOMS">Player Rooms</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-[#b5bac1]">
                  Slowmode
                </label>
                <select
                  value={slowmodeSec}
                  onChange={(e) => setSlowmodeSec(Number(e.target.value))}
                  className="h-10 w-full rounded-md bg-[#1e1f22] px-2.5 text-sm text-white outline-none"
                >
                  <option value={0}>Off</option>
                  <option value={3}>3 seconds</option>
                  <option value={5}>5 seconds</option>
                  <option value={10}>10 seconds</option>
                  <option value={30}>30 seconds</option>
                </select>
              </div>
            </div>
          )}

          {channel.kind === "VOICE" && (
            <div className="space-y-2">
              <div className="flex justify-between text-[11px] font-bold uppercase text-[#b5bac1]">
                <span>User Limit</span>
                <span className="text-white">{maxUsers} players</span>
              </div>
              <input
                type="range"
                min={2}
                max={32}
                value={maxUsers}
                onChange={(e) => setMaxUsers(Number(e.target.value))}
                className="w-full accent-[#5865f2]"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {(["DUO", "TRIO", "SQUAD", "CUSTOM"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`h-8 rounded text-[11px] font-bold ${
                      preset === p ? "bg-[#5865f2] text-white" : "bg-[#2b2d31] text-[#b5bac1]"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setLocked((v) => !v)}
              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                locked ? "bg-[#da373c]/20 text-[#ffb4b6]" : "bg-[#2b2d31] text-[#dbdee1]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                {locked ? "Locked (Staff only)" : "Unlocked (Everyone can join/chat)"}
              </span>
              <span className="text-xs font-bold uppercase">{locked ? "ON" : "OFF"}</span>
            </button>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1e1f22] pt-3">
            <div className="flex gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="h-9 rounded-md bg-[#2b2d31] px-3 text-xs font-semibold text-[#f0b232] hover:bg-[#3f4147]"
                >
                  Clear Chat
                </button>
              )}
              {(isAdmin || !channel.isSystem) && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="h-9 rounded-md bg-[#da373c]/20 px-3 text-xs font-semibold text-[#ffb4b6] hover:bg-[#da373c] hover:text-white"
                >
                  Delete
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-md bg-[#5865f2] px-4 text-xs font-semibold text-white hover:bg-[#4752c4]"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
