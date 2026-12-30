"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/client-api";

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    const res = await apiFetch("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.data.error || "Reset failed.");
      return;
    }
    setDone(true);
  };

  return (
    <div className="p-6 sm:p-8">
      <p className="type-eyebrow-sm text-[#b8c0d4]">[ PASSWORD RESET ]</p>
      <h1 className="type-h2 mt-2 text-[#f4f5f8]">Set new password</h1>

      {!token ? (
        <div className="mt-5 space-y-4 border border-[#e53c97] bg-[#ff3b1f]/20/40 p-4 text-[14px]">
          <p>Missing reset token. Request a new password reset link.</p>
          <Link href="/forgot-password" className="btn-primary w-full">
            Request new link
          </Link>
        </div>
      ) : done ? (
        <div className="mt-6 space-y-4 border border-white/12 bg-[#1c202c] p-5 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-[#38bdf8]" />
          <p className="text-[15px] font-[600] text-[#f4f5f8]">
            Password updated successfully
          </p>
          <p className="text-[13px] text-[#b8c0d4]">
            All old sessions have been signed out for security.
          </p>
          <Link href="/login" className="btn-primary w-full">
            Sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div className="promo-peach-note border border-[#e53c97] px-4 py-3 text-[13px] text-[#f4f5f8]">
              {error}
            </div>
          )}
          <div>
            <label className="mb-2 block text-[14px] font-[600] text-[#f4f5f8]">
              New password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-console"
            />
          </div>
          <div>
            <label className="mb-2 block text-[14px] font-[600] text-[#f4f5f8]">
              Confirm new password
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input-console"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Updating..." : "Update password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="bg-[#11131a] py-14 text-[#f4f5f8] sm:py-20">
      <div className="mx-auto max-w-[560px] px-4 sm:px-6">
        <div className="dither-brand p-5 sm:p-8">
          <div className="shadow-form-card relative z-10 overflow-hidden rounded-b-[16px] border border-white/12 bg-[#11131a]">
            <div className="h-1.5 w-full bg-[#151821]" />
            <Suspense fallback={<div className="p-8 text-[14px] text-[#b8c0d4]">Loading...</div>}>
              <ResetPasswordForm />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
