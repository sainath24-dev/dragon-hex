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
    <div className="bg-[#fcfbfc] py-14 text-[#18171d] sm:py-20">
      <div className="mx-auto max-w-[560px] px-4 sm:px-6">
        <div className="dither-brand p-5 sm:p-8">
          <div className="shadow-form-card relative z-10 overflow-hidden rounded-b-[16px] border border-[#d1d0d3] bg-[#fcfbfc]">
            <div className="h-1.5 w-full bg-[#18171d]" />
            <div className="p-6 sm:p-8">
              <p className="type-eyebrow-sm text-[#74717a]">[ PASSWORD RESET ]</p>
              <h1 className="type-h2 mt-2 text-[#18171d]">Forgot password</h1>
              <p className="mt-2 text-[14px] leading-6 text-[#74717a]">
                Enter the email linked to your account. We&apos;ll send a link valid for 30 minutes.
              </p>

              {error && (
                <div className="promo-peach-note mt-5 border border-[#e53c97] px-4 py-3 text-[13px] text-[#18171d]">
                  {error}
                </div>
              )}

              {sentMessage ? (
                <div className="mt-6 space-y-4 border border-[#d1d0d3] bg-[#f2f1f5] p-5 text-center">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-[#7759c2]" />
                  <p className="text-[14px] text-[#18171d]">{sentMessage}</p>
                  <Link href="/login" className="btn-primary w-full">
                    Back to sign in
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div>
                    <label className="mb-2 block text-[14px] font-[600] text-[#18171d]">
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
                  <p className="text-center text-[14px] text-[#74717a]">
                    Remembered it?{" "}
                    <Link href="/login" className="text-[#7759c2] underline underline-offset-4">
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
