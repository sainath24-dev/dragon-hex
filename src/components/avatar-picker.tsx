"use client";

import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";

const MAX_BYTES = 5 * 1024 * 1024;
const SIZE = 256;

function compressAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image."));
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.floor((img.width - minSide) / 2));
        const sy = Math.max(0, Math.floor((img.height - minSide) / 2));
        const canvas = document.createElement("canvas");
        canvas.width = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable."));
          return;
        }
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, SIZE, SIZE);
        let url = canvas.toDataURL("image/webp", 0.82);
        if (!url.startsWith("data:image/webp")) {
          url = canvas.toDataURL("image/jpeg", 0.8);
        }
        resolve(url);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function AvatarPicker({
  value,
  ign,
  onChange,
}: {
  value: string;
  ign: string;
  onChange: (next: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use PNG, JPG, or WebP.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image must be under 5 MB.");
      return;
    }
    setBusy(true);
    try {
      const url = await compressAvatar(file);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load photo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden border border-white/25 bg-gradient-to-r from-[#ff4d2e] to-[#ff6b4a] text-white">
        {value ? (
          <img src={value} alt={ign} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mono text-[22px] font-medium">
            {ign.slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="btn-outline !h-[38px] !px-3.5 !text-[13px]"
          >
            <Camera className="h-4 w-4 text-[#ff6a00]" />
            {busy ? "Uploading..." : value ? "Change photo" : "Upload photo"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[4px] border border-white/12 px-3 text-[13px] text-[#b8c0d4] hover:border-[#e53c97] hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          )}
        </div>
        <p className="text-[12px] text-[#b8c0d4]">Square PNG, JPG, or WebP. Shown on your card &amp; Players page.</p>
        {error && <p className="text-[12px] text-[#e53c97]">{error}</p>}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFile}
        className="hidden"
      />
    </div>
  );
}
