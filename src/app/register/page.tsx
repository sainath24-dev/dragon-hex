"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers";
import { apiFetch } from "@/lib/client-api";
import type { PublicUser } from "@/lib/types";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, pushToast } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    ign: "",
    ffUid: "",
    phone: "",
    inGameRole: "RUSHER",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await apiFetch<{ user: PublicUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.data.error || "Could not create account");
      return;
    }

    await refreshUser();
    pushToast({ tone: "success", title: "Account Created", detail: `Welcome, ${res.data.user.ign}` });
    router.push("/dashboard");
  };

  return (
    <div className="bg-[#fcfbfc] py-16 text-[#18171d]">
      <div className="mx-auto max-w-[720px] px-4 sm:px-6">
        <div className="dither-brand p-5 sm:p-8">
          <div className="shadow-form-card relative z-10 overflow-hidden rounded-b-[16px] border border-[#d1d0d3] bg-[#fcfbfc]">
            <div className="h-1.5 w-full bg-[#18171d]" />
            <div className="p-8">
              <p className="type-eyebrow-sm text-[#74717a]">[ CREATE ACCOUNT ]</p>
              <h1 className="type-h2 mt-2 text-[#18171d]">Player sign up</h1>
              <p className="mt-2 text-[15px] text-[#74717a]">
                Enter your real Free Fire IGN and UID for tournament check-in.
              </p>

              {error && (
                <div className="promo-peach-note mt-5 border border-[#e53c97] px-4 py-3 text-[14px] text-[#18171d]">
                  {error}
                </div>
              )}

              <a href="/api/auth/google" className="btn-outline mt-6 w-full !text-[15px]">
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24z" />
                  <path fill="#FBBC05" d="M5.29 14.3A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.3V6.59H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.41l4.01-3.11z" />
                  <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z" />
                </svg>
                <span>Continue with Google</span>
              </a>

              <div className="my-5 flex items-center gap-3 text-[12px] uppercase text-[#74717a]">
                <span className="h-px flex-1 bg-[#e8e7eb]" />
                <span className="font-mono text-[10px]">or create with email</span>
                <span className="h-px flex-1 bg-[#e8e7eb]" />
              </div>

              <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="input-console"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    In-Game Name (IGN)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.ign}
                    onChange={(e) => setForm({ ...form, ign: e.target.value })}
                    className="input-console"
                    placeholder="e.g. DHX_SHADOW"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Free Fire UID (7–14 digits)
                  </label>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    value={form.ffUid}
                    onChange={(e) => setForm({ ...form, ffUid: e.target.value.replace(/\D/g, "") })}
                    className="input-console font-mono"
                    placeholder="1849203411"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Primary role
                  </label>
                  <select
                    value={form.inGameRole}
                    onChange={(e) => setForm({ ...form, inGameRole: e.target.value })}
                    className="input-console"
                  >
                    <option value="RUSHER">Rusher</option>
                    <option value="IGL">IGL (In-Game Leader)</option>
                    <option value="SNIPER">Sniper</option>
                    <option value="SUPPORT">Support</option>
                    <option value="FLEX">Flex</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-console"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Mobile number (10 digits)
                  </label>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })
                    }
                    className="input-console font-mono"
                    placeholder="9876543210"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-[15px] font-[600] text-[#18171d]">
                    Password (minimum 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="input-console"
                  />
                </div>

                <div className="sm:col-span-2">
                  <p className="mb-4 text-[13px] leading-5 text-[#74717a]">
                    By registering you agree to our{" "}
                    <Link href="/legal/anti-cheat" className="text-[#7759c2] underline">
                      Fair Play Rules
                    </Link>{" "}
                    and{" "}
                    <Link href="/legal/terms" className="text-[#7759c2] underline">
                      Terms of Service
                    </Link>
                    .
                  </p>
                  <button type="submit" disabled={submitting} className="btn-primary w-full">
                    {submitting ? "Creating..." : "Create account"}
                  </button>
                  <p className="mt-4 text-center text-[14px] text-[#74717a]">
                    Already registered?{" "}
                    <Link href="/login" className="text-[#7759c2] underline underline-offset-4">
                      Sign in
                    </Link>
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
