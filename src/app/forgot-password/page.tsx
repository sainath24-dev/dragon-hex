"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/client-api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSentMessage("");
    setSubmitting(true);
    const res = await apiFetch<{ message: string }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.data.error || "Could not send reset email.");
      return;
    }
    setSentMessage(
      res.data.message || "If an account exists for that email, a reset link has been sent."
    );
  };

  return (
    <div className="bg-[#0c0d14] py-14 text-[#f4f5f8] sm:py-20">
      <div className="mx-auto max-w-[560px] px-4 sm:px-6">
        <div className="dither-brand p-5 sm:p-8">
          <div className="shadow-form-card relative z-10 overflow-hidden rounded-b-[16px] border border-white/12 bg-[#0c0d14]">
            <div className="h-1.5 w-full bg-[#090a10]" />
            <div className="p-6 sm:p-8">
              <p className="type-eyebrow-sm text-[#9aa0b4]">[ PASSWORD RESET ]</p>
              <h1 className="type-h2 mt-2 text-[#f4f5f8]">Forgot password</h1>
              <p className="mt-2 text-[14px] leading-6 text-[#9aa0b4]">
                Enter the email linked to your account. We&apos;ll send a link valid for 30 minutes.
              </p>

              {error && (
                <div className="promo-peach-note mt-5 border border-[#e53c97] px-4 py-3 text-[13px] text-[#f4f5f8]">
                  {error}
                </div>
              )}

              {sentMessage ? (
                <div className="mt-6 space-y-4 border border-white/12 bg-[#141622] p-5 text-center">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-[#38bdf8]" />
                  <p className="text-[14px] text-[#f4f5f8]">{sentMessage}</p>
                  <Link href="/login" className="btn-primary w-full">
                    Back to sign in
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div>
                    <label className="mb-2 block text-[14px] font-[600] text-[#f4f5f8]">
                      Email address
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input-console"
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-primary w-full">
                    {submitting ? "Sending..." : "Send reset link"}
                  </button>
                  <p className="text-center text-[14px] text-[#9aa0b4]">
                    Remembered it?{" "}
                    <Link href="/login" className="text-[#38bdf8] underline underline-offset-4">
                      Sign in
                    </Link>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
