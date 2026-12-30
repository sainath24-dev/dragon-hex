"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { AdminImagePicker } from "./admin-image-picker";
import { useAuth } from "./providers";
import { apiFetch } from "@/lib/client-api";
import type { NewsCategory, NewsPost } from "@/lib/types";

const EMPTY_NEWS = {
  title: "",
  summary: "",
  body: "",
  category: "CAFE" as NewsCategory,
  coverImage: "",
  published: true,
};

export function AdminNewsManager({
  posts,
  isAdmin,
  onReload,
}: {
  posts: NewsPost[];
  isAdmin: boolean;
  onReload: () => void;
}) {
  const { pushToast } = useAuth();
  const [form, setForm] = useState(EMPTY_NEWS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_NEWS);
    setModalOpen(true);
  };

  const openEdit = (p: NewsPost) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      summary: p.summary,
      body: p.body,
      category: p.category,
      coverImage: p.coverImage || "",
      published: p.published,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      summary: form.summary.trim(),
      body: form.body.trim(),
      category: form.category,
      coverImage: form.coverImage.trim(),
      published: form.published,
    };

    const res = editingId
      ? await apiFetch(`/api/news/${encodeURIComponent(editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      : await apiFetch("/api/news", {
          method: "POST",
          body: JSON.stringify(payload),
        });
    setSaving(false);

    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: editingId ? "Post updated" : "Post published" });
    setModalOpen(false);
    setEditingId(null);
    onReload();
  };

  const handleDelete = async (id: string) => {
    const res = await apiFetch(`/api/news/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      pushToast({ tone: "error", title: "Delete failed", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: "Post deleted" });
    setConfirmDeleteId(null);
    onReload();
  };

  const inputCls =
    "h-[42px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[13px] text-[#fcfbfc] focus:border-[#7759c2] focus:outline-none";
  const labelCls = "mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] uppercase text-[#c4cbe0]">
          {posts.length} news &amp; cafe post(s)
        </p>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="btn-primary-inverse !h-[38px] !px-4 !text-[12px]"
          >
            <Plus className="h-4 w-4" /> New Post
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {posts.map((p) => (
          <div key={p.id} className="flex flex-col border border-[#45424d] bg-[#24232a] p-4">
            <div className="flex items-start gap-3">
              {p.coverImage && (
                <img
                  src={p.coverImage}
                  alt={p.title}
                  className="h-14 w-24 shrink-0 border border-[#45424d] object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] uppercase text-[#fcdfd2]">
                  {p.category} · {p.published ? "PUBLISHED" : "DRAFT"}
                </p>
                <p className="mt-1 text-[16px] font-[660] text-[#fcfbfc]">{p.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[12px] text-[#c4cbe0]">{p.summary}</p>
              </div>
            </div>
            {isAdmin && (
              <div className="mt-3 flex items-center gap-2 border-t border-[#45424d]/70 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex h-[32px] items-center gap-1 rounded-[4px] bg-[#fcfbfc] px-3 text-[11px] font-[660] text-[#18171d]"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                {confirmDeleteId === p.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="h-[32px] rounded-[4px] bg-[#e53c97] px-3 text-[11px] font-[660] text-[#fcfbfc]"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-[32px] rounded-[4px] border border-[#45424d] px-2.5 text-[11px] text-[#c4cbe0]"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(p.id)}
                    className="ml-auto inline-flex h-[32px] items-center rounded-[4px] border border-[#45424d] px-2.5 text-[#c4cbe0] hover:border-[#e53c97]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {posts.length === 0 && (
          <div className="border border-[#45424d] bg-[#24232a] p-10 text-center text-[13px] text-[#c4cbe0] md:col-span-2">
            No news posts yet. Click New Post to publish cafe updates or LAN announcements.
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#18171d]/85 p-3 backdrop-blur-sm sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-[#45424d] bg-[#24232a] text-[#fcfbfc]">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#45424d] bg-[#212028] px-5 py-4">
              <h3 className="text-[18px] font-[660]">{editingId ? "Edit post" : "New news post"}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-[4px] border border-[#45424d] p-1.5 text-[#c4cbe0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <label className={labelCls}>Title</label>
                <input
                  required
                  minLength={4}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as NewsCategory })}
                    className={inputCls}
                  >
                    <option value="CAFE">Cafe</option>
                    <option value="TOURNAMENT">Tournament</option>
                    <option value="LAN">LAN Event</option>
                    <option value="UPDATE">Update</option>
                  </select>
                </div>
                <label className="flex items-end gap-2 pb-2.5 text-[13px] text-[#fcfbfc]">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                    className="h-4 w-4 accent-[#7759c2]"
                  />
                  Published
                </label>
              </div>
              <div>
                <label className={labelCls}>Short summary</label>
                <input
                  required
                  minLength={8}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Full article</label>
                <textarea
                  required
                  minLength={15}
                  rows={5}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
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
                  {saving ? "Saving..." : editingId ? "Save post" : "Publish post"}
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
