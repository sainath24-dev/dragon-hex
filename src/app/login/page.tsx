"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";
import type { PublicUser } from "@/lib/types";

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.3V6.59H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.41l4.01-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

const OAUTH_ERRORS: Record<string, string> = {
  google_cancelled: "Google sign-in was cancelled.",
  oauth_not_configured: "Google sign-in is not configured on this server yet.",
  oauth_expired: "Sign-in session expired. Please try again.",
  oauth_exchange_failed: "Could not complete Google sign-in. Enable Google provider in Supabase Auth.",
  google_email_unverified: "Your Google account email must be verified.",
  suspended: "This account has been suspended for violating fair-play rules.",
};

function LoginFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshUser, pushToast } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const errKey = params.get("error");
    if (errKey && OAUTH_ERRORS[errKey]) {
      setError(OAUTH_ERRORS[errKey]);
    }
  }, [params]);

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
    <div className="p-6 sm:p-8">
      <p className="font-mono text-[12px] uppercase text-[#74717a]">[ SIGN IN ]</p>
      <h2 className="type-h3 mt-2 text-[#18171d]">Player or admin login</h2>

      <div className="mt-4 rounded-[8px] bg-[#f2f1f5] px-3 py-2 text-[14px] text-[#74717a]">
        New here?{" "}
        <Link href="/register" className="text-[#7759c2] underline underline-offset-4">
          Create an account
        </Link>
      </div>

      {error && (
        <div className="promo-peach-note mt-4 border border-[#e53c97] px-4 py-3 text-[13px] text-[#18171d]">
          {error}
        </div>
      )}

      {/* Continue with Google (Supabase OAuth PKCE) */}
      <a href="/api/auth/google" className="btn-outline mt-5 w-full !text-[15px]">
        <GoogleIcon />
        <span>Continue with Google</span>
      </a>

      <div className="my-5 flex items-center gap-3 text-[12px] uppercase text-[#74717a]">
        <span className="h-px flex-1 bg-[#e8e7eb]" />
        <span className="font-mono text-[10px]">or email / phone</span>
        <span className="h-px flex-1 bg-[#e8e7eb]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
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
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="text-[15px] font-[600] text-[#18171d]">Password</label>
            <Link
              href="/forgot-password"
              className="text-[13px] font-[500] text-[#7759c2] underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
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
  );
}

export default function LoginPage() {
  return (
    <div className="bg-[#fcfbfc] text-[#18171d]">
      <div className="mx-auto grid min-h-[calc(100vh-120px)] max-w-[1170px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-16">
        <div className="lg:col-span-6">
          <p className="type-eyebrow text-[#74717a]">[ ACCOUNT ACCESS ]</p>
          <h1 className="type-h1 mt-3 text-[#18171d]">Welcome back.</h1>
          <p className="mt-4 max-w-[460px] text-[16px] leading-[24px] text-[#74717a] sm:text-[18px] sm:leading-[26px]">
            Sign in to manage squads, check Room IDs, join voice chat, and view live standings.
          </p>
          <div className="mt-8 border-t border-[#e8e7eb] pt-6">
            <div className="flex items-center justify-between border-b border-[#e8e7eb] py-4 text-[15px] font-[600] sm:text-[16px]">
              <span>Direct squad registration</span>
              <span className="font-mono text-[11px] text-[#74717a] sm:text-[12px]">NO GATEWAY</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#e8e7eb] py-4 text-[15px] font-[600] sm:text-[16px]">
              <span>Room ID &amp; password vault</span>
              <span className="font-mono text-[11px] text-[#74717a] sm:text-[12px]">REGISTERED ONLY</span>
            </div>
            <div className="flex items-center justify-between border-b border-[#e8e7eb] py-4 text-[15px] font-[600] sm:text-[16px]">
              <span>Squad &amp; lobby voice channels</span>
              <span className="font-mono text-[11px] text-[#74717a] sm:text-[12px]">LIVEKIT</span>
            </div>
          </div>
        </div>

        <div className="dither-brand p-5 sm:p-10 lg:col-span-6">
          <div className="shadow-form-card relative z-10 overflow-hidden rounded-b-[16px] border border-[#d1d0d3] bg-[#fcfbfc]">
            <div className="h-1.5 w-full bg-[#18171d]" />
            <Suspense fallback={<div className="p-8 text-[14px] text-[#74717a]">Loading...</div>}>
              <LoginFormInner />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
