"use client";

import { useState } from "react";
import { AdminImagePicker } from "./admin-image-picker";
import { useAuth } from "./providers";
import { apiFetch } from "@/lib/client-api";

export function AdminCafePhotos({
  initial,
  isAdmin,
  onReload,
}: {
  initial: { pcArena?: string; consoleLounge?: string };
  isAdmin: boolean;
  onReload: () => void;
}) {
  const { pushToast } = useAuth();
  const [pcArena, setPcArena] = useState(initial.pcArena || "");
  const [consoleLounge, setConsoleLounge] = useState(initial.consoleLounge || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const res = await apiFetch("/api/cafe-photos", {
      method: "PATCH",
      body: JSON.stringify({ pcArena, consoleLounge }),
    });
    setSaving(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not save photos", detail: res.data.error });
      return;
    }
    pushToast({ tone: "success", title: "Cafe photos updated on /about" });
    onReload();
  };

  return (
    <div className="space-y-5 border border-[#45424d] bg-[#24232a] p-5">
      <div>
        <h3 className="text-[18px] font-[660] text-[#fcfbfc]">Real Gaming Cafe Photos</h3>
        <p className="mt-1 text-[13px] text-[#a2a1a6]">
          Upload actual photos from your Cuttack arena. Shown on the public /about page (no AI images).
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <AdminImagePicker
          label="PC Gaming Arena Photo"
          value={pcArena}
          onChange={setPcArena}
        />
        <AdminImagePicker
          label="Console Lounge Photo"
          value={consoleLounge}
          onChange={setConsoleLounge}
        />
      </div>

      {isAdmin && (
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="btn-primary-inverse !h-[42px] !px-5 !text-[13px] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save cafe photos"}
        </button>
      )}
    </div>
  );
}
