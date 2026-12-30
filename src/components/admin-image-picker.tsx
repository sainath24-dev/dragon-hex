"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, Trash2 } from "lucide-react";

interface AdminImagePickerProps {
  value: string;
  onChange: (next: string) => void;
  label?: string;
}

const MAX_BYTES_RAW = 6 * 1024 * 1024; // 6 MB input cap before compression
const MAX_WIDTH = 960;
const MAX_DATA_URL_LEN = 240_000;

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image file."));
      img.onload = () => {
        const scale = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not available."));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        let url = canvas.toDataURL("image/webp", 0.78);
        if (!url.startsWith("data:image/webp") || url.length > MAX_DATA_URL_LEN) {
          url = canvas.toDataURL("image/jpeg", 0.74);
        }
        if (url.length > MAX_DATA_URL_LEN) {
          url = canvas.toDataURL("image/jpeg", 0.56);
        }
        if (url.length > MAX_DATA_URL_LEN) {
          reject(new Error("Image is still too large. Pick a smaller poster."));
          return;
        }
        resolve(url);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminImagePicker({
  value,
  onChange,
  label = "Poster / Banner Image (optional)",
}: AdminImagePickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showUrl, setShowUrl] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");

    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use PNG, JPG, or WebP.");
      return;
    }
    if (file.size > MAX_BYTES_RAW) {
      setError("File must be under 6 MB.");
      return;
    }

    setBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onChange(dataUrl);
      setShowUrl(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="font-mono text-[10px] uppercase tracking-wider text-[#c4cbe0]">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUrl((v) => !v)}
            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#c4cbe0] hover:text-[#fcfbfc]"
          >
            <Link2 className="h-3 w-3" /> {showUrl ? "Hide URL" : "Paste URL"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setError("");
              }}
              className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#fcdfd2] hover:underline"
            >
              <Trash2 className="h-3 w-3" /> Remove
            </button>
          )}
        </div>
      </div>

      {value ? (
        <div className="relative overflow-hidden border border-[#45424d] bg-[#18171d]">
          <div className="aspect-[16/9] w-full">
            <img
              src={value}
              alt="Event poster preview"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between border-t border-[#45424d] bg-[#212028] px-3 py-2">
            <span className="truncate font-mono text-[10px] text-[#c4cbe0]">
              {value.startsWith("data:") ? "Uploaded image ready" : value}
            </span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="shrink-0 font-mono text-[10px] uppercase text-[#fcfbfc] hover:underline"
            >
              Replace
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-dashed border-[#45424d] bg-[#18171d] px-4 py-4 text-[13px] text-[#c4cbe0] transition hover:border-[#fcfbfc] hover:text-[#fcfbfc] disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4 text-[#fc6d26]" />
          <span>{busy ? "Processing..." : "Upload poster (PNG, JPG, WebP)"}</span>
        </button>
      )}

      {showUrl && (
        <input
          type="url"
          value={value.startsWith("data:") ? "" : value}
          onChange={(e) => {
            setError("");
            onChange(e.target.value.trim());
          }}
          placeholder="https://example.com/poster.jpg"
          className="h-[38px] w-full rounded-[4px] border border-[#45424d] bg-[#18171d] px-3 text-[12px] text-[#fcfbfc] placeholder:text-[#c4cbe0] focus:border-[#7759c2] focus:outline-none"
        />
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFile}
        className="hidden"
      />

      {error && <p className="text-[11px] text-[#e53c97]">{error}</p>}
    </div>
  );
}
