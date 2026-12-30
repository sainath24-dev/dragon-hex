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

              <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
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
