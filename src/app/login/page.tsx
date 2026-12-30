"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";
import type { PublicUser } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, pushToast } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await apiFetch<{ user: PublicUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier: email, password }),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.data.error || "Sign in failed");
      return;
    }

    await refreshUser();
    pushToast({ tone: "success", title: `Welcome back, ${res.data.user.ign}` });
    const role = res.data.user.role;
    if (role === "ADMIN" || role === "SUPER_ADMIN" || role === "SCORER") {
      router.push("/admin");
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <div className="mx-auto grid min-h-[calc(100vh-120px)] max-w-[1170px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center">
        {/* Left copy column matching GitLab sales split */}
        <div className="lg:col-span-6">
          <p className="type-eyebrow text-[#74717a]">[ ACCOUNT ACCESS ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Welcome back.</h1>
          <p className="mt-4 max-w-[460px] text-[18px] leading-[26px] text-[#74717a]">
            Sign in to manage squads, check Room IDs, join voice chat, and view live standings.
          </p>
          <div className="mt-8 border-t border-[#e8e7eb] pt-6">
            <div className="flex items-center justify-between border-b border-[#e8e7eb] py-4 text-[16px] font-[600]">
              <span>Direct squad registration</span>
              <span className="font-mono text-[12px] text-[#74717a]">NO GATEWAY</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#e8e7eb] py-4 text-[16px] font-[600]">
              <span>Room ID &amp; password vault</span>
              <span className="font-mono text-[12px] text-[#74717a]">REGISTERED ONLY</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#e8e7eb] py-4 text-[16px] font-[600]">
              <span>Squad &amp; lobby voice channels</span>
              <span className="font-mono text-[12px] text-[#74717a]">LIVEKIT</span>
            </div>
          </div>
        </div>

        {/* Right form card floating over brand halftone dither */}
        <div className="dither-brand p-6 sm:p-10 lg:col-span-6">
          <div className="shadow-form-card relative z-10 overflow-hidden rounded-b-[16px] border border-[#d1d0d3] bg-[#fcfbfc]">
            <div className="h-1.5 w-full bg-[#18171d]" />
            <div className="p-8">
              <p className="font-mono text-[12px] uppercase text-[#74717a]">[ SIGN IN ]</p>
              <h2 className="type-h3 mt-2 text-[#18171d]">Player or admin login</h2>

              <div className="mt-4 rounded-[8px] bg-[#f2f1f5] px-3 py-2 text-[14px] text-[#74717a]">
                New here?{" "}
                <Link href="/register" className="text-[#7759c2] underline underline-offset-4">
                  Create an account
                </Link>
              </div>

              {error && (
                <div className="promo-peach-note mt-4 border border-[#e53c97] px-4 py-3 text-[14px] text-[#18171d]">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Email or mobile number
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-console"
                    placeholder="you@example.com or 9876543210"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-console"
                    placeholder="Enter your password"
                  />
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  {submitting ? "Verifying..." : "Sign in"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
